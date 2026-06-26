/**
 * Nutrition Knowledge Base Initialization
 * 
 * Loads and populates the nutrition database with Indian ingredients
 */

import { Firestore } from '@google-cloud/firestore';
import { logger } from '../lib/logger.js';

const firestore = new Firestore({
  projectId: process.env.GCP_PROJECT_ID
});

/**
 * Indian Ingredient Nutrition Database
 * Includes macros, micros, cost estimates, and availability
 */
const NUTRITION_KB_DATA = {
  // Grains & Cereals
  'quinoa': {
    category: 'grain',
    nutrition: { calories: 120, protein: 4.4, carbs: 21.3, fat: 1.9, fiber: 2.8, iron: 1.5, gi: 53 },
    cost: { avg: 800, unit: 'kg' },
    availability: 'urban_supermarkets',
    substitutes: ['dalia', 'brown_rice', 'jowar'],
    regionalName: { hindi: 'क्विनोआ', tamil: 'குயினோவா' }
  },
  'dalia': {
    category: 'grain',
    nutrition: { calories: 110, protein: 3.5, carbs: 23, fat: 0.5, fiber: 5, iron: 1.2, gi: 45 },
    cost: { avg: 60, unit: 'kg' },
    availability: 'everywhere',
    substitutes: ['oats', 'brown_rice'],
    regionalName: { hindi: 'दलिया', tamil: 'உடைத்த கோதுமை' }
  },
  'brown_rice': {
    category: 'grain',
    nutrition: { calories: 112, protein: 2.6, carbs: 23.5, fat: 0.9, fiber: 1.8, iron: 0.8, gi: 55 },
    cost: { avg: 80, unit: 'kg' },
    availability: 'everywhere',
    substitutes: ['white_rice', 'quinoa'],
    regionalName: { hindi: 'ब्राउन राइस', tamil: 'கைகுத்தல் அரிசி' }
  },

  // Fruits
  'avocado': {
    category: 'fruit',
    nutrition: { calories: 160, protein: 2, carbs: 8.5, fat: 14.7, fiber: 6.7, potassium: 485 },
    cost: { avg: 250, unit: 'piece' },
    availability: 'urban_supermarkets',
    substitutes: ['banana_with_nuts', 'mashed_banana_flaxseed'],
    regionalName: { hindi: 'एवोकाडो', tamil: 'வெண்ணெய் பழம்' }
  },
  'banana': {
    category: 'fruit',
    nutrition: { calories: 89, protein: 1.1, carbs: 22.8, fat: 0.3, fiber: 2.6, potassium: 358, gi: 51 },
    cost: { avg: 5, unit: 'piece' },
    availability: 'everywhere',
    substitutes: ['sapota', 'mango'],
    regionalName: { hindi: 'केला', tamil: 'வாழைப்பழம்' },
    warnings: { kidney_disease: 'High potassium - limit to 1 per day' }
  },
  'jamun': {
    category: 'fruit',
    nutrition: { calories: 60, protein: 0.7, carbs: 15.5, fat: 0.2, fiber: 0.9, gi: 25 },
    cost: { avg: 80, unit: 'kg' },
    availability: 'seasonal_summer',
    substitutes: ['blueberries', 'amla'],
    regionalName: { hindi: 'जामुन', tamil: 'நாவல் பழம்' },
    benefits: { diabetes: 'Excellent for diabetes - low GI' }
  },

  // Seeds & Nuts
  'chia_seeds': {
    category: 'seeds',
    nutrition: { calories: 138, protein: 4.7, carbs: 12, fat: 8.7, fiber: 9.8, omega3: 5 },
    cost: { avg: 1500, unit: 'kg' },
    availability: 'urban_supermarkets',
    substitutes: ['sabja_seeds', 'flaxseeds'],
    regionalName: { hindi: 'चिया बीज', tamil: 'சியா விதை' }
  },
  'sabja_seeds': {
    category: 'seeds',
    nutrition: { calories: 130, protein: 4, carbs: 13, fat: 7, fiber: 7, omega3: 2.5 },
    cost: { avg: 200, unit: 'kg' },
    availability: 'everywhere',
    substitutes: ['chia_seeds'],
    regionalName: { hindi: 'तुलसी के बीज', tamil: 'துளசி விதை' }
  },
  'flaxseeds': {
    category: 'seeds',
    nutrition: { calories: 134, protein: 4.6, carbs: 7.3, fat: 10.6, fiber: 6.8, omega3: 6.4 },
    cost: { avg: 200, unit: 'kg' },
    availability: 'everywhere',
    substitutes: ['chia_seeds', 'sabja_seeds'],
    regionalName: { hindi: 'अलसी', tamil: 'ஆளி விதை' },
    benefits: { heart: 'High omega-3 for heart health' }
  },
  'walnuts': {
    category: 'nuts',
    nutrition: { calories: 185, protein: 4.3, carbs: 3.9, fat: 18.5, fiber: 1.9, omega3: 2.5 },
    cost: { avg: 800, unit: 'kg' },
    availability: 'everywhere',
    substitutes: ['almonds', 'cashews'],
    regionalName: { hindi: 'अखरोट', tamil: 'வால்நட்' }
  },

  // Vegetables
  'kale': {
    category: 'vegetable',
    nutrition: { calories: 35, protein: 2.9, carbs: 4.4, fat: 1.5, fiber: 4.1, vitaminK: 390 },
    cost: { avg: 200, unit: 'kg' },
    availability: 'urban_supermarkets',
    substitutes: ['palak', 'bathua', 'moringa_leaves'],
    regionalName: { hindi: 'केल', tamil: 'கேல்' },
    warnings: { warfarin: 'High vitamin K - may affect blood thinners' }
  },
  'palak': {
    category: 'vegetable',
    nutrition: { calories: 23, protein: 2.9, carbs: 3.6, fat: 0.4, fiber: 2.2, iron: 2.7, vitaminK: 380 },
    cost: { avg: 40, unit: 'kg' },
    availability: 'everywhere',
    substitutes: ['kale', 'amaranth_leaves'],
    regionalName: { hindi: 'पालक', tamil: 'கீரை' },
    warnings: { kidney_disease: 'High oxalates - limit intake' }
  },
  'moringa_leaves': {
    category: 'vegetable',
    nutrition: { calories: 64, protein: 9.4, carbs: 8.3, fat: 1.4, fiber: 2, iron: 4, calcium: 185 },
    cost: { avg: 150, unit: 'kg' },
    availability: 'south_india',
    substitutes: ['kale', 'palak'],
    regionalName: { hindi: 'सहजन के पत्ते', tamil: 'முருங்கை கீரை' },
    benefits: { pregnancy: 'Rich in iron and calcium' }
  },

  // Proteins
  'tofu': {
    category: 'protein',
    nutrition: { calories: 76, protein: 8, carbs: 1.9, fat: 4.8, fiber: 0.3, calcium: 350 },
    cost: { avg: 300, unit: 'kg' },
    availability: 'urban_supermarkets',
    substitutes: ['paneer', 'sprouted_moong'],
    regionalName: { hindi: 'टोफू', tamil: 'டோஃபூ' }
  },
  'paneer': {
    category: 'protein',
    nutrition: { calories: 265, protein: 18, carbs: 1.2, fat: 20.8, fiber: 0, calcium: 200 },
    cost: { avg: 350, unit: 'kg' },
    availability: 'everywhere',
    substitutes: ['tofu', 'hung_curd'],
    regionalName: { hindi: 'पनीर', tamil: 'பன்னீர்' },
    warnings: { high_cholesterol: 'High saturated fat' }
  },

  // Specialty Items
  'spirulina': {
    category: 'supplement',
    nutrition: { calories: 20, protein: 4, carbs: 1.7, fat: 0.5, fiber: 0.3, iron: 2 },
    cost: { avg: 2000, unit: 'kg' },
    availability: 'health_stores',
    substitutes: ['moringa_powder', 'wheat_grass'],
    regionalName: { hindi: 'स्पिरुलिना', tamil: 'ஸ்பிருலினா' }
  }
};

export async function initializeNutritionKB() {
  try {
    logger.info('[Nutrition KB] Checking if KB exists...');

    const kbCollection = firestore.collection('nutrition_kb');
    const snapshot = await kbCollection.limit(1).get();

    if (!snapshot.empty) {
      logger.info('[Nutrition KB] Knowledge base already populated');
      return;
    }

    logger.info('[Nutrition KB] Populating knowledge base with Indian ingredients...');

    const batch = firestore.batch();
    let count = 0;

    for (const [key, data] of Object.entries(NUTRITION_KB_DATA)) {
      const docRef = kbCollection.doc(key);
      batch.set(docRef, {
        ...data,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
      count++;
    }

    await batch.commit();

    logger.info(`[Nutrition KB] ✅ Successfully populated ${count} ingredients`);
  } catch (error) {
    logger.error('[Nutrition KB] Failed to initialize:', { error });
    // Don't throw - allow server to start even if KB init fails
  }
}

export { NUTRITION_KB_DATA };
