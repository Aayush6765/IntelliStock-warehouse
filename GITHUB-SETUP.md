# GitHub setup — Windows

## 1. Install Git

Install Git for Windows from https://git-scm.com/download/win. Open **Git Bash** or a terminal in the StockPilot project folder and verify:

```bash
git --version
```

## 2. Create the GitHub repository

On GitHub, create a **private** repository named `stockpilot-warehouse`. Leave the options to add a README, `.gitignore`, and license unchecked because the project already has them.

## 3. Start tracking this project

Run these commands in the folder containing `package.json`:

```bash
git init
git add .
git status
```

Review the status. Confirm `.env` and generated folders are not listed. Then run:

```bash
git commit -m "chore: establish StockPilot baseline"
git branch -M main
git remote add origin https://github.com/YOUR-GITHUB-USERNAME/stockpilot-warehouse.git
git push -u origin main
```

Use your real GitHub username and the exact URL from your repository page.

## 4. Everyday routine

Before starting a change:

```bash
git pull
```

After editing a small feature:

```bash
git status
git diff
git add app/path/to/file.tsx
git commit -m "feat: describe your feature"
git push
```

Replace the example file path with the files you actually changed. If the change spans several files, stage each relevant path or use `git add .` only after reviewing `git status` carefully.

## 5. Keep backups small

Git tracks source history, so you normally do not need to make a new full ZIP after every change. Keep the original large project ZIP as a separate backup. Do not delete it until the GitHub repository has been pushed and verified.
