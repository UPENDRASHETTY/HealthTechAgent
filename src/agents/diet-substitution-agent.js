/**
 * Agent 3: Diet Substitution Agent
 * 
 * Suggests nutritionally equivalent food substitutions using:
 * - Gemini 2.5 Pro for nutrition matching and reasoning
 * - Firestore for nutrition knowledge base
 * - Patient medical context for safety checks
 */

import { BaseAgent } from './base-agent.js';
import { VertexAI } from '@google-cloud/vertexai';
import { Firestore } from '@google-cloud/firestore';
import { logger } from '../lib/logger.js';

export class DietSubstitutionAgent extends BaseAgent {
  constructor(config = {}) {
    super('DietSubstitutionAgent', config);
    
    this.vertexAI = new VertexAI({
      project: process.env.GCP_PROJECT_ID,
      location: process.env.GCP_LOCATION || 'asia-south1'
    });
    
    this.firestore = new Firestore({
      projectId: process.env.GCP_PROJECT_ID
    });

    // Substitution result schema
    this.substitutionSchema = {
      type: 'object',
      properties: {
        substitutions: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              original: { type: 'string' },
              substitute: { type: 'string' },
              nutritionMatch: { type: 'number', description: 'Match percentage 0-100' },
              costComparison: {
                type: 'object',
                properties: {
                  original: { type: 'string' },
                  substitute: { type: 'string' },
                  savings: { type: 'string' }
                }
              },
              warnings: {
                type: 'array',
                items: { type: 'string' }
              },
              availability: { type: 'string' },
              reasoning: { type: 'string' }
            },
            required: ['original', 'substitute', 'nutritionMatch']
          }
        },
        modifiedRecipe: { type: 'string' },
        overallNutrition: {
          type: 'object',
          properties: {
            calories: { type: 'number' },
            protein: { type: 'number' },
            carbs: { type: 'number' },
            fat: { type: 'number' },
            fiber: { type: 'number' }
          }
        }
      },
      required: ['substitutions']
    };
  }

  /**
   * Main execution: Parse constraints → Match nutrition → Safety check → Generate substitutions
   */
  async execute(input, metadata = {}) {
    const { 
      patientId, 
      originalPlan, 
      constraints = {} 
    } = input;

    logger.info('[DietSubstitutionAgent] Starting substitution', {
      patientId,
      originalPlan: originalPlan.substring(0, 100),
      constraints
    });

    // Step 1: Parse original plan and extract ingredients
    const ingredients = await this.parseIngredients(originalPlan);

    // Step 2: Get patient medical context
    const medicalContext = await this.getPatientMedicalContext(patientId);

    // Step 3: Load nutrition knowledge base
    const nutritionKB = await this.loadNutritionKB();

    // Step 4: Generate substitutions using Gemini
    const substitutionResult = await this.generateSubstitutions(
      ingredients,
      constraints,
      medicalContext,
      nutritionKB
    );

    // Step 5: Validate safety for patient's conditions
    const safetyValidation = await this.validateSafety(
      substitutionResult.substitutions,
      medicalContext
    );

    return {
      ...substitutionResult,
      safetyWarnings: safetyValidation.warnings,
      medicalConsiderations: safetyValidation.considerations,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Parse original meal plan to extract ingredients
   */
  async parseIngredients(originalPlan) {
    const model = this.vertexAI.getGenerativeModel({
      model: process.env.GEMINI_MODEL || 'gemini-2.0-flash-exp',
      generationConfig: {
        temperature: 0.1,
        responseMimeType: 'application/json'
      }
    });

    const prompt = `Extract all ingredients from this meal plan or recipe. Return as a JSON array of ingredient objects.

Meal Plan:
${originalPlan}

For each ingredient, extract:
- name: ingredient name
- quantity: amount (with unit)
- category: grain/vegetable/fruit/protein/dairy/fat/spice

Return format: {"ingredients": [{"name": "...", "quantity": "...", "category": "..."}]}`;

    try {
      const result = await model.generateContent(prompt);
      const data = JSON.parse(result.response.candidates[0].content.parts[0].text);
      
      logger.info('[DietSubstitutionAgent] Ingredients parsed', {
        count: data.ingredients.length
      });

      return data.ingredients;
    } catch (error) {
      logger.error('[DietSubstitutionAgent] Ingredient parsing failed', { error });
      return [];
    }
  }

  /**
   * Get patient medical context for safety checks
   */
  async getPatientMedicalContext(patientId) {
    try {
      const patientDoc = await this.firestore
        .collection('patients')
        .doc(patientId)
        .get();

      if (!patientDoc.exists) {
        return {
          conditions: [],
          allergies: [],
          medications: [],
          dietaryRestrictions: []
        };
      }

      const data = patientDoc.data();
      
      return {
        conditions: data.conditions || [],
        allergies: data.allergies || [],
        medications: data.medications || [],
        dietaryRestrictions: data.dietaryRestrictions || [],
        isPregnant: data.isPregnant || false,
        hasKidneyDisease: data.conditions?.includes('chronic_kidney_disease'),
        hasDiabetes: data.conditions?.includes('diabetes') || 
                    data.conditions?.includes('type_2_diabetes')
      };
    } catch (error) {
      logger.error('[DietSubstitutionAgent] Failed to get medical context', { error });
      return { conditions: [], allergies: [], medications: [], dietaryRestrictions: [] };
    }
  }

  /**
   * Load nutrition knowledge base from Firestore
   */
  async loadNutritionKB() {
    try {
      const kbSnapshot = await this.firestore
        .collection('nutrition_kb')
        .get();

      const kb = {};
      kbSnapshot.forEach(doc => {
        kb[doc.id] = doc.data();
      });

      logger.info('[DietSubstitutionAgent] Nutrition KB loaded', {
        entriesCount: Object.keys(kb).length
      });

      return kb;
    } catch (error) {
      logger.error('[DietSubstitutionAgent] Failed to load nutrition KB', { error });
      // Return minimal KB for demo
      return this.getDefaultNutritionKB();
    }
  }

  /**
   * Generate substitutions using Gemini with nutrition reasoning
   */
  async generateSubstitutions(ingredients, constraints, medicalContext, nutritionKB) {
    const model = this.vertexAI.getGenerativeModel({
      model: process.env.GEMINI_MODEL || 'gemini-2.0-flash-exp',
      generationConfig: {
        temperature: 0.3,
        responseMimeType: 'application/json',
        responseSchema: this.substitutionSchema
      }
    });

    const unavailableList = constraints.unavailable || [];
    const budgetLevel = constraints.budget || 'medium';
    const preferences = constraints.preferences || [];
    const allergies = constraints.allergies || medicalContext.allergies || [];

    const kbContext = Object.entries(nutritionKB).slice(0, 50).map(([name, data]) => 
      `${name}: ${JSON.stringify(data)}`
    ).join('\n');

    const prompt = `You are an expert nutritionist specializing in Indian cuisine and medical nutrition therapy.

INGREDIENTS TO SUBSTITUTE:
${ingredients.map(ing => `- ${ing.name} (${ing.quantity})`).join('\n')}

CONSTRAINTS:
- Unavailable: ${unavailableList.join(', ') || 'None'}
- Budget: ${budgetLevel}
- Dietary Preferences: ${preferences.join(', ') || 'None'}
- Allergies: ${allergies.join(', ') || 'None'}

MEDICAL CONTEXT:
- Conditions: ${medicalContext.conditions.join(', ') || 'None'}
- Is Pregnant: ${medicalContext.isPregnant ? 'Yes' : 'No'}
- Has Diabetes: ${medicalContext.hasDiabetes ? 'Yes' : 'No'}
- Has Kidney Disease: ${medicalContext.hasKidneyDisease ? 'Yes' : 'No'}
- Current Medications: ${medicalContext.medications.join(', ') || 'None'}

NUTRITION KNOWLEDGE BASE (Indian ingredients):
${kbContext}

TASK:
For each unavailable or problematic ingredient, suggest:
1. A culturally appropriate Indian substitute
2. Nutrition comparison (match percentage)
3. Cost comparison (₹)
4. Regional availability
5. Any medical warnings
6. Reasoning for the substitution

SAFETY RULES:
- Diabetes: Avoid high glycemic index foods
- Kidney Disease: Limit potassium and phosphorus
- Pregnancy: Avoid raw papaya, excess fenugreek, certain fish
- Check drug-food interactions (e.g., warfarin + leafy greens)

Also provide:
- Modified recipe with substitutions
- Overall nutrition totals (calories, protein, carbs, fat, fiber)

Return structured JSON matching the schema.`;

    try {
      const result = await model.generateContent(prompt);
      const substitutionData = JSON.parse(
        result.response.candidates[0].content.parts[0].text
      );

      logger.info('[DietSubstitutionAgent] Substitutions generated', {
        count: substitutionData.substitutions.length
      });

      return substitutionData;
    } catch (error) {
      logger.error('[DietSubstitutionAgent] Substitution generation failed', { error });
      throw error;
    }
  }

  /**
   * Validate safety of substitutions against medical conditions
   */
  async validateSafety(substitutions, medicalContext) {
    const warnings = [];
    const considerations = [];

    for (const sub of substitutions) {
      // Check diabetes considerations
      if (medicalContext.hasDiabetes) {
        if (this.isHighGlycemicIndex(sub.substitute)) {
          warnings.push(
            `${sub.substitute}: High glycemic index - may spike blood sugar. Monitor glucose levels.`
          );
        }
      }

      // Check kidney disease considerations
      if (medicalContext.hasKidneyDisease) {
        if (this.isHighPotassium(sub.substitute)) {
          warnings.push(
            `${sub.substitute}: High potassium content - limit portions due to kidney disease.`
          );
        }
      }

      // Check pregnancy safety
      if (medicalContext.isPregnant) {
        if (this.isUnsafeForPregnancy(sub.substitute)) {
          warnings.push(
            `${sub.substitute}: Not recommended during pregnancy. Please consult your doctor.`
          );
        }
      }

      // Check drug interactions
      if (medicalContext.medications.length > 0) {
        const interactions = this.checkDrugFoodInteractions(
          sub.substitute,
          medicalContext.medications
        );
        warnings.push(...interactions);
      }
    }

    // General considerations
    if (medicalContext.hasDiabetes) {
      considerations.push('Monitor portion sizes and carbohydrate intake');
      considerations.push('Check blood glucose 2 hours after meals');
    }

    if (medicalContext.isPregnant) {
      considerations.push('Ensure adequate folic acid, iron, and calcium intake');
      considerations.push('Stay hydrated and eat small frequent meals');
    }

    logger.info('[DietSubstitutionAgent] Safety validation complete', {
      warningsCount: warnings.length,
      considerationsCount: considerations.length
    });

    return { warnings, considerations };
  }

  /**
   * Helper: Check if ingredient has high glycemic index
   */
  isHighGlycemicIndex(ingredient) {
    const highGI = ['white rice', 'white bread', 'potato', 'corn flakes', 'watermelon'];
    return highGI.some(item => ingredient.toLowerCase().includes(item));
  }

  /**
   * Helper: Check if ingredient has high potassium
   */
  isHighPotassium(ingredient) {
    const highK = ['banana', 'potato', 'spinach', 'tomato', 'orange', 'dates'];
    return highK.some(item => ingredient.toLowerCase().includes(item));
  }

  /**
   * Helper: Check if ingredient is unsafe during pregnancy
   */
  isUnsafeForPregnancy(ingredient) {
    const unsafe = ['raw papaya', 'pineapple', 'fenugreek', 'sesame seeds', 'ajinomoto'];
    return unsafe.some(item => ingredient.toLowerCase().includes(item));
  }

  /**
   * Helper: Check drug-food interactions
   */
  checkDrugFoodInteractions(ingredient, medications) {
    const interactions = [];

    // Warfarin interactions
    if (medications.some(med => med.toLowerCase().includes('warfarin'))) {
      if (['spinach', 'kale', 'cabbage', 'broccoli'].some(food => 
        ingredient.toLowerCase().includes(food)
      )) {
        interactions.push(
          `${ingredient}: High vitamin K - may affect warfarin efficacy. Maintain consistent intake.`
        );
      }
    }

    // Metformin interactions
    if (medications.some(med => med.toLowerCase().includes('metformin'))) {
      if (ingredient.toLowerCase().includes('grapefruit')) {
        interactions.push(
          `${ingredient}: May interact with metformin. Consult your doctor.`
        );
      }
    }

    return interactions;
  }

  /**
   * Get default nutrition KB (fallback)
   */
  getDefaultNutritionKB() {
    return {
      'quinoa': {
        category: 'grain',
        nutrition: { calories: 120, protein: 4.4, carbs: 21.3, fat: 1.9, fiber: 2.8 },
        cost: 800,
        availability: 'urban_supermarkets'
      },
      'dalia': {
        category: 'grain',
        nutrition: { calories: 110, protein: 3.5, carbs: 23, fat: 0.5, fiber: 5 },
        cost: 60,
        availability: 'everywhere'
      },
      'avocado': {
        category: 'fat',
        nutrition: { calories: 160, protein: 2, carbs: 8.5, fat: 14.7, fiber: 6.7 },
        cost: 250,
        availability: 'urban_supermarkets'
      },
      'banana': {
        category: 'fruit',
        nutrition: { calories: 89, protein: 1.1, carbs: 22.8, fat: 0.3, fiber: 2.6 },
        cost: 5,
        availability: 'everywhere'
      },
      'chia_seeds': {
        category: 'seeds',
        nutrition: { calories: 138, protein: 4.7, carbs: 12, fat: 8.7, fiber: 9.8 },
        cost: 1500,
        availability: 'urban_supermarkets'
      },
      'sabja_seeds': {
        category: 'seeds',
        nutrition: { calories: 130, protein: 4, carbs: 13, fat: 7, fiber: 7 },
        cost: 200,
        availability: 'everywhere'
      }
    };
  }
}
