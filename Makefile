.PHONY: help install start build preview pool og lint knip format format-check typecheck test test-watch test-coverage test-e2e fix check clean

default: help

help: ## Display available commands
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | awk -F ':.*?## ' '{printf "\033[36m%-20s\033[0m %s\n", $$1, $$2}'

# Installation & build

install: ## Install all dependencies
	npm install

start: ## Start in development (http://localhost:4903)
	npm run dev

build: ## Build for production (dist/)
	npm run build

preview: build ## Preview the production build (http://localhost:4903)
	npm run preview

pool: ## Regenerate public/people.json from Wikidata (~10 min, resumes from scripts/.cache)
	npm run pool

og: ## Render public/og.png (social sharing image) from design/og.html
	npm run og

# Code quality

lint: ## ESLint
	npm run lint

knip: ## Find unused files, exports and dependencies
	npm run knip

format: ## Format with Prettier
	npm run format

format-check: ## Check formatting with Prettier
	npm run format:check

typecheck: ## TypeScript type check
	npm run typecheck

fix: format lint ## Format and lint

check: build lint typecheck knip format-check test ## Run every check
	@echo "All checks passed!"

# Tests

test: ## Unit and component tests
	npm test

test-watch: ## Tests in watch mode
	npm run test:watch

test-coverage: ## Tests with coverage of src/lib and scripts/lib
	npm run test:coverage

test-e2e: ## End-to-end tests in Chromium (Playwright, one worker)
	npx playwright install chromium
	npm run test:e2e

clean: ## Remove build outputs, coverage and dependencies
	rm -rf dist coverage node_modules playwright-report test-results
