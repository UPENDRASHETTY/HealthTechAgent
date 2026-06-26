# Contributing to MedSync AI Backend

Thank you for your interest in contributing! This document provides guidelines for contributing to the MedSync AI Backend project.

## Development Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/kalamkaar9404/vibecodehack.git
   cd vibecodehack
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up GCP**
   ```bash
   chmod +x scripts/setup-gcp.sh
   ./scripts/setup-gcp.sh
   ```

4. **Configure environment**
   ```bash
   cp .env.example .env
   # Edit .env with your credentials
   ```

5. **Run development server**
   ```bash
   npm run dev
   ```

## Project Structure

```
src/
├── agents/           # AI agents (anonymization, retrieval, diet)
├── orchestrator/     # Nasiko orchestration framework
├── routes/           # Express API routes
├── middleware/       # Express middleware (auth, errors)
├── init/             # Bootstrap and initialization
└── lib/              # Shared utilities
```

## Coding Standards

### JavaScript Style

- Use ES6+ features (async/await, destructuring, etc.)
- Use `const` and `let`, never `var`
- Use arrow functions for callbacks
- Use template literals for string interpolation
- Add JSDoc comments for all public functions

### Naming Conventions

- **Files**: kebab-case (`anonymization-agent.js`)
- **Classes**: PascalCase (`AnonymizationAgent`)
- **Functions**: camelCase (`detectPII`)
- **Constants**: UPPER_SNAKE_CASE (`MAX_FILE_SIZE`)

### Example

```javascript
/**
 * Detects PII in medical document text
 * @param {string} text - Document text
 * @param {string} redactionLevel - "strict" or "moderate"
 * @returns {Promise<Array>} Array of PII entities
 */
async function detectPII(text, redactionLevel) {
  // Implementation
}
```

## Adding a New Agent

1. **Create agent file**
   ```javascript
   // src/agents/my-agent.js
   import { BaseAgent } from './base-agent.js';
   
   export class MyAgent extends BaseAgent {
     constructor(config = {}) {
       super('MyAgent', config);
     }
     
     async execute(input, metadata) {
       // Agent logic
       return result;
     }
   }
   ```

2. **Register agent**
   ```javascript
   // src/init/agents.js
   import { MyAgent } from '../agents/my-agent.js';
   
   const myAgent = new MyAgent();
   nasiko.registerAgent('my-agent', myAgent);
   ```

3. **Create route**
   ```javascript
   // src/routes/my-agent.js
   router.post('/', async (req, res, next) => {
     const result = await nasiko.executeAgent('my-agent', req.body);
     res.json(result);
   });
   ```

4. **Add tests**
   ```javascript
   // tests/my-agent.test.js
   describe('MyAgent', () => {
     it('should execute successfully', async () => {
       // Test implementation
     });
   });
   ```

## Adding a New Workflow

```javascript
// src/init/agents.js
nasiko.defineWorkflow('my-workflow', {
  name: 'My Workflow',
  description: 'Description of what this workflow does',
  steps: [
    {
      name: 'step1',
      type: 'agent',
      agentName: 'agent1',
      inputMapping: (context) => context.input
    },
    {
      name: 'step2',
      type: 'agent',
      agentName: 'agent2',
      inputMapping: (context) => ({
        data: context.results.step1.output
      })
    }
  ]
});
```

## Testing

### Run Tests
```bash
npm test
```

### Run with Coverage
```bash
npm test -- --coverage
```

### Test API Endpoints
```bash
chmod +x scripts/test-api.sh
./scripts/test-api.sh
```

## Logging

Use the centralized logger:

```javascript
import { logger } from '../lib/logger.js';

logger.info('Operation completed', { duration: 1234 });
logger.warn('Resource limit approaching', { usage: 0.85 });
logger.error('Operation failed', { error: err.message });
```

## Error Handling

Always use try-catch and throw descriptive errors:

```javascript
import { APIError } from '../middleware/errorHandler.js';

if (!patientId) {
  throw new APIError('patientId is required', 400);
}

try {
  // Operation
} catch (error) {
  logger.error('[MyAgent] Operation failed', { error });
  throw new APIError(`MyAgent failed: ${error.message}`, 500);
}
```

## Git Workflow

1. **Create a feature branch**
   ```bash
   git checkout -b feature/my-feature
   ```

2. **Make changes and commit**
   ```bash
   git add .
   git commit -m "feat: add new feature"
   ```

3. **Push and create PR**
   ```bash
   git push origin feature/my-feature
   ```

### Commit Messages

Follow [Conventional Commits](https://www.conventionalcommits.org/):

- `feat:` New feature
- `fix:` Bug fix
- `docs:` Documentation changes
- `style:` Code style changes (formatting)
- `refactor:` Code refactoring
- `test:` Adding tests
- `chore:` Maintenance tasks

Examples:
```
feat: add patient onboarding workflow
fix: correct PII detection for phone numbers
docs: update API examples
refactor: simplify agent registration
```

## Pull Request Process

1. Update documentation if needed
2. Add tests for new features
3. Ensure all tests pass
4. Update CHANGELOG.md
5. Request review from maintainers

## Security

- Never commit credentials or API keys
- Use environment variables for secrets
- Follow HIPAA compliance guidelines
- Encrypt sensitive data at rest
- Use HTTPS for all external communications

## Questions?

Open an issue or reach out to the maintainers!
