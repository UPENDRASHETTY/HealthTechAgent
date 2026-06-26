/**
 * Nasiko - Agent Orchestration Framework for MedSync AI
 * 
 * Nasiko orchestrates multiple specialized agents with:
 * - Agent lifecycle management
 * - Inter-agent communication
 * - State management
 * - Error handling and recovery
 * - Logging and observability
 */

import { logger } from '../lib/logger.js';
import { v4 as uuidv4 } from 'uuid';

export class AgentTask {
  constructor(taskId, agentName, input, metadata = {}) {
    this.taskId = taskId;
    this.agentName = agentName;
    this.input = input;
    this.metadata = metadata;
    this.status = 'pending'; // pending, running, completed, failed
    this.result = null;
    this.error = null;
    this.startTime = null;
    this.endTime = null;
  }

  start() {
    this.status = 'running';
    this.startTime = Date.now();
  }

  complete(result) {
    this.status = 'completed';
    this.result = result;
    this.endTime = Date.now();
  }

  fail(error) {
    this.status = 'failed';
    this.error = error;
    this.endTime = Date.now();
  }

  getDuration() {
    if (this.startTime && this.endTime) {
      return this.endTime - this.startTime;
    }
    return null;
  }
}

export class NasikoOrchestrator {
  constructor() {
    this.agents = new Map(); // agentName -> agent instance
    this.workflows = new Map(); // workflowName -> workflow definition
    this.activeTasks = new Map(); // taskId -> AgentTask
    this.taskHistory = [];
  }

  /**
   * Register an agent with the orchestrator
   */
  registerAgent(name, agentInstance) {
    logger.info(`[Nasiko] Registering agent: ${name}`);
    this.agents.set(name, agentInstance);
  }

  /**
   * Define a workflow - a sequence or parallel execution of agents
   */
  defineWorkflow(name, definition) {
    logger.info(`[Nasiko] Defining workflow: ${name}`);
    this.workflows.set(name, definition);
  }

  /**
   * Execute a single agent task
   */
  async executeAgent(agentName, input, metadata = {}) {
    const taskId = uuidv4();
    const task = new AgentTask(taskId, agentName, input, metadata);
    this.activeTasks.set(taskId, task);

    logger.info(`[Nasiko] Starting task ${taskId} for agent ${agentName}`);
    task.start();

    try {
      const agent = this.agents.get(agentName);
      if (!agent) {
        throw new Error(`Agent ${agentName} not registered`);
      }

      const result = await agent.execute(input, metadata);
      task.complete(result);

      logger.info(`[Nasiko] Task ${taskId} completed in ${task.getDuration()}ms`, {
        agentName,
        duration: task.getDuration()
      });

      return {
        taskId,
        status: 'completed',
        result,
        duration: task.getDuration()
      };
    } catch (error) {
      task.fail(error.message);
      logger.error(`[Nasiko] Task ${taskId} failed:`, {
        agentName,
        error: error.message,
        stack: error.stack
      });

      throw error;
    } finally {
      this.activeTasks.delete(taskId);
      this.taskHistory.push(task);
      
      // Keep only last 100 tasks in history
      if (this.taskHistory.length > 100) {
        this.taskHistory.shift();
      }
    }
  }

  /**
   * Execute a workflow
   */
  async executeWorkflow(workflowName, input, metadata = {}) {
    const workflow = this.workflows.get(workflowName);
    if (!workflow) {
      throw new Error(`Workflow ${workflowName} not defined`);
    }

    const workflowId = uuidv4();
    logger.info(`[Nasiko] Starting workflow ${workflowName} (${workflowId})`);

    const context = {
      workflowId,
      workflowName,
      input,
      metadata,
      results: {},
      startTime: Date.now()
    };

    try {
      const result = await this._executeWorkflowSteps(workflow.steps, context);
      
      logger.info(`[Nasiko] Workflow ${workflowName} completed`, {
        workflowId,
        duration: Date.now() - context.startTime
      });

      return {
        workflowId,
        status: 'completed',
        result,
        duration: Date.now() - context.startTime
      };
    } catch (error) {
      logger.error(`[Nasiko] Workflow ${workflowName} failed:`, {
        workflowId,
        error: error.message
      });
      throw error;
    }
  }

  /**
   * Execute workflow steps (sequential or parallel)
   */
  async _executeWorkflowSteps(steps, context) {
    for (const step of steps) {
      if (step.type === 'agent') {
        // Execute single agent
        const input = step.inputMapping ? step.inputMapping(context) : context.input;
        const result = await this.executeAgent(step.agentName, input, {
          ...context.metadata,
          workflowId: context.workflowId,
          stepName: step.name
        });
        
        context.results[step.name] = result.result;
      } else if (step.type === 'parallel') {
        // Execute multiple agents in parallel
        const promises = step.agents.map(agentConfig => {
          const input = agentConfig.inputMapping 
            ? agentConfig.inputMapping(context) 
            : context.input;
          return this.executeAgent(agentConfig.agentName, input, {
            ...context.metadata,
            workflowId: context.workflowId,
            stepName: agentConfig.name
          });
        });

        const results = await Promise.all(promises);
        step.agents.forEach((agentConfig, index) => {
          context.results[agentConfig.name] = results[index].result;
        });
      } else if (step.type === 'conditional') {
        // Conditional execution
        const condition = step.condition(context);
        if (condition) {
          await this._executeWorkflowSteps(step.thenSteps, context);
        } else if (step.elseSteps) {
          await this._executeWorkflowSteps(step.elseSteps, context);
        }
      }
    }

    // Return final result based on output mapping
    return context.results;
  }

  /**
   * Get agent status
   */
  getAgentStatus(agentName) {
    const agent = this.agents.get(agentName);
    if (!agent) {
      return { status: 'not_registered' };
    }

    const recentTasks = this.taskHistory
      .filter(task => task.agentName === agentName)
      .slice(-10);

    const successCount = recentTasks.filter(t => t.status === 'completed').length;
    const failureCount = recentTasks.filter(t => t.status === 'failed').length;

    return {
      status: 'registered',
      recentTaskCount: recentTasks.length,
      successRate: recentTasks.length > 0 
        ? (successCount / recentTasks.length * 100).toFixed(2) + '%'
        : 'N/A',
      averageDuration: recentTasks.length > 0
        ? Math.round(recentTasks.reduce((sum, t) => sum + (t.getDuration() || 0), 0) / recentTasks.length)
        : null
    };
  }

  /**
   * Get orchestrator status
   */
  getStatus() {
    return {
      registeredAgents: Array.from(this.agents.keys()),
      definedWorkflows: Array.from(this.workflows.keys()),
      activeTaskCount: this.activeTasks.size,
      totalTasksExecuted: this.taskHistory.length,
      agentStatus: Object.fromEntries(
        Array.from(this.agents.keys()).map(name => [name, this.getAgentStatus(name)])
      )
    };
  }
}

// Global orchestrator instance
export const nasiko = new NasikoOrchestrator();
