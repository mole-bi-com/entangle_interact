# Git Branching & Deployment Policy

**Last Updated**: 2025-10-11
**Maintainer**: Entangle Platform Team

## Overview

This document defines the Git workflow, branch naming conventions, and deployment policies for the Entangle Interactive platform.

---

## Branch Strategy

### Main Branches

#### `main` (Protected)
- **Purpose**: Production-ready code
- **Auto-Deploy**: AWS Amplify → https://main.d2nsi582lmr8cv.amplifyapp.com
- **Protection Rules**:
  - Direct commits prohibited
  - Requires pull request with code review
  - All tests must pass before merge
  - Only team leads can merge to main

#### `develop` (Staging)
- **Purpose**: Integration branch for tested features
- **Auto-Deploy**: Staging environment (if configured)
- **Protection Rules**:
  - Direct commits allowed for hotfixes only
  - Feature branches merge here first
  - Weekly sync to main after QA approval

---

## Branch Naming Conventions

### Feature Branches
**Pattern**: `feature/descriptive-name`

**Examples**:
- `feature/ai-summary-generation`
- `feature/patient-video-consultation`
- `feature/doctor-dashboard-improvements`

**Lifecycle**:
1. Create from `develop` (or `main` if no develop branch)
2. Develop and test locally
3. Create PR to `develop` (or `main`)
4. Delete after successful merge

### Backend Service Branches
**Pattern**: `backend/service-name` or `backend/service-name-feature`

**Examples**:
- `backend/patient-service`
- `backend/medical-content-api`
- `backend/auth-service-improvements`

**Use Case**: Backend Lambda service development or infrastructure changes

### Hotfix Branches
**Pattern**: `hotfix/issue-description`

**Examples**:
- `hotfix/ai-summary-infinite-loop`
- `hotfix/cors-configuration`
- `hotfix/patient-registration-error`

**Lifecycle**:
1. Create from `main`
2. Apply critical fix
3. Create PR to `main` AND `develop`
4. Deploy immediately after merge
5. Delete after successful merge

### Bugfix Branches
**Pattern**: `bugfix/issue-description`

**Examples**:
- `bugfix/consultation-session-sync`
- `bugfix/user-id-not-found`
- `bugfix/typescript-build-errors`

**Use Case**: Non-critical bug fixes that can wait for regular deployment cycle

### Experimental Branches
**Pattern**: `experiment/feature-name`

**Examples**:
- `experiment/gpt5-integration`
- `experiment/avatar-streaming-v2`

**Use Case**: Proof-of-concept or R&D work that may not be merged

---

## Commit Message Conventions

Follow **Conventional Commits** specification:

### Format
```
<type>(<scope>): <subject>

<body>

<footer>
```

### Types
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `refactor`: Code refactoring
- `test`: Test additions or corrections
- `chore`: Build process, dependencies, tooling
- `perf`: Performance improvements
- `style`: Code style changes (formatting, no logic change)

### Examples

**Feature**:
```
feat(patient-service): implement AI summary auto-generation

- Add generateAISummaryInternal() for background processing
- Trigger AI generation on patient creation
- Use GPT-5 model with medical specialist prompt

🤖 Generated with Claude Code
Co-Authored-By: Claude <noreply@anthropic.com>
```

**Hotfix**:
```
fix: resolve AI summary infinite loop causing page crash

- Remove auto-generation logic from useEffect
- Remove toast from dependency array
- Prevent infinite re-render cycle

Fixes #123

🤖 Generated with Claude Code
Co-Authored-By: Claude <noreply@anthropic.com>
```

**Chore**:
```
chore(deps): add node-fetch dependency for OpenAI SDK

- Add node-fetch@2.7.0 to patient-service
- Required for OpenAI SDK compatibility
- Deploy Lambda with bundled dependencies
```

---

## Deployment Workflow

### Development Flow
```
1. Create feature branch
   └─> git checkout -b feature/my-feature

2. Develop with frequent commits
   └─> git add .
   └─> git commit -m "feat: implement feature X"

3. Push to remote
   └─> git push -u origin feature/my-feature

4. Create Pull Request
   └─> Target: develop (or main if no develop)
   └─> Request code review
   └─> Ensure CI/CD passes

5. Merge & Deploy
   └─> Squash merge recommended
   └─> Delete branch after merge
   └─> Auto-deploy to production (main) or staging (develop)
```

### Backend Lambda Deployment
```
1. Make changes in backend/service-name/

2. Test locally (optional)
   └─> cd backend/service-name
   └─> npm install
   └─> serverless invoke local -f functionName

3. Deploy to dev environment
   └─> npx serverless deploy --stage dev

4. Test on dev environment
   └─> Check CloudWatch logs
   └─> Verify API endpoints

5. Commit changes
   └─> git add .
   └─> git commit -m "feat(service-name): description"

6. Deploy to production
   └─> npx serverless deploy --stage prod
   └─> Or merge to main for automatic deployment
```

### Emergency Hotfix Workflow
```
1. Create hotfix branch from main
   └─> git checkout main
   └─> git pull origin main
   └─> git checkout -b hotfix/critical-issue

2. Apply fix and test
   └─> Make minimal changes
   └─> Test thoroughly

3. Commit with clear description
   └─> git commit -m "hotfix: fix critical issue X"

4. Push and create PR
   └─> git push -u origin hotfix/critical-issue
   └─> Create PR to main (urgent review)

5. Deploy immediately after merge
   └─> AWS Amplify auto-deploys
   └─> Monitor production logs

6. Backport to develop
   └─> git checkout develop
   └─> git merge hotfix/critical-issue
   └─> git push origin develop
```

---

## Branch Cleanup Policy

### When to Delete Branches

**Local Branches**:
```bash
# Delete merged feature branch
git branch -d feature/my-feature

# Force delete unmerged branch (use with caution)
git branch -D experiment/failed-test
```

**Remote Branches**:
```bash
# Delete remote branch after PR merge
git push origin --delete feature/my-feature
```

### Automatic Cleanup
- GitHub: Enable "Automatically delete head branches" in repository settings
- Delete branches immediately after successful PR merge
- Keep main and develop branches permanently

### Branch Retention
- **Keep**: `main`, `develop`
- **Keep for 30 days**: Merged feature branches (GitHub archive)
- **Delete immediately**:
  - Merged hotfix branches
  - Merged bugfix branches
  - Abandoned experiment branches

---

## Code Review Guidelines

### Pull Request Requirements

**Before Creating PR**:
1. ✅ All tests pass locally
2. ✅ Code follows project style guide
3. ✅ No console.log or debug code
4. ✅ Documentation updated (if needed)
5. ✅ CLAUDE.md updated (for architecture changes)

**PR Description Template**:
```markdown
## Summary
Brief description of changes

## Type of Change
- [ ] Feature
- [ ] Bug fix
- [ ] Hotfix
- [ ] Documentation
- [ ] Refactoring

## Changes Made
- Bullet point list of changes
- Include file paths for context

## Testing Done
- Describe testing approach
- Include test results or screenshots

## Deployment Notes
- Any special deployment steps
- Environment variable changes
- Database migrations needed

## Related Issues
Closes #123
```

### Review Process
1. **Self-Review**: Review your own PR before requesting review
2. **Code Review**: At least 1 approval required
3. **CI/CD Checks**: All automated tests must pass
4. **Merge Strategy**:
   - **Squash Merge**: For feature branches (recommended)
   - **Merge Commit**: For hotfixes (preserves history)
   - **Rebase**: Never use (team decision)

---

## Current Branch Status

### Active Branches (2025-10-11)
- ✅ `main` - Production (up to date)
- 🔄 `backend/medical-content-api` - Medical content service development
- 🔄 `feature/frontend-avatar-response-panel` - Avatar UI improvements

### Stale Branches (Recommend Cleanup)
- ⚠️ `feature/backend-api-integration` - May be obsolete, check with team
- ⚠️ `feature/video-only-consultation-system` - Check if merged or abandoned
- ⚠️ `pre-merge-baseline` - Likely safe to delete after verification

### Cleanup Commands
```bash
# Review branch status
git branch -a

# Delete local stale branches
git branch -d feature/video-only-consultation-system
git branch -d pre-merge-baseline

# Delete remote stale branches (after team confirmation)
git push origin --delete feature/backend-api-integration
git push origin --delete feature/video-only-consultation-system
git push origin --delete pre-merge-baseline
```

---

## Best Practices

### Do's ✅
- Create feature branches for all new work
- Use descriptive branch names
- Commit frequently with meaningful messages
- Pull latest changes before starting new work
- Test before creating PR
- Delete branches after merge
- Use conventional commit format
- Add Claude Code attribution when applicable

### Don'ts ❌
- Direct commit to main (use PR instead)
- Commit secrets or credentials
- Create branches from outdated main
- Leave stale branches for >30 days
- Commit untested code
- Use generic commit messages ("fix", "update")
- Skip code review process
- Force push to shared branches

---

## Troubleshooting

### Sync Fork with Upstream
```bash
git fetch origin
git checkout main
git merge origin/main
```

### Undo Last Commit (Not Pushed)
```bash
git reset --soft HEAD~1
```

### Discard Local Changes
```bash
git restore <file>
# Or discard all changes
git restore .
```

### Resolve Merge Conflicts
```bash
# 1. Pull latest changes
git pull origin main

# 2. Resolve conflicts in editor
# 3. Mark as resolved
git add <conflicted-file>

# 4. Complete merge
git commit -m "merge: resolve conflicts with main"
```

---

## References

- [Conventional Commits](https://www.conventionalcommits.org/)
- [GitHub Flow](https://guides.github.com/introduction/flow/)
- [Git Best Practices](https://git-scm.com/book/en/v2)
- Project: [CLAUDE.md](../CLAUDE.md)
- Project: [README.md](../README.md)

---

**Questions?** Contact: Entangle Platform Team
**Document Version**: 1.0.0
