# Guide de contribution

Ce document définit les conventions à suivre pour le projet.

## Table des matières

1. [Convention de nommage des branches](#convention-de-nommage-des-branches)
2. [Workflow Git](#workflow-git)

---

## Convention de nommage des branches

**Format :**

```
<type>/<fonctionnalite>
```

| Type    | Description                      |
| ------- | -------------------------------- |
| feature | Nouvelle fonctionnalité          |
| fix     | Correction de bug                |
| hotfix  | Correction urgente en production |
| chore   | Maintenance technique            |
| test    | Ajout ou modification de tests   |


**Règles :**

* Minuscules uniquement
* Séparer les mots par des tirets (`-`)
* Fonctionnalité en français et écrite de manière claire

## Workflow Git

### Messages de commit

**Format :**

```
<type>(<scope>): <description>

```

| Type     | Utilisation                                      |
| -------- | ------------------------------------------------ |
| feat     | Nouvelle fonctionnalité                          |
| fix      | Correction de bug                                |
| docs     | Documentation uniquement                         |
| style    | Formatage du code (indentation, espaces, lint)   |
| refactor | Refactorisation sans ajout de fonctionnalité     |
| test     | Ajout ou modification de tests                   |
| chore    | Tâches de maintenance (CI, dépendances, tooling) |


**Exemples :**

```
feat(user): ajout de l'authentification par email
fix(stats): correction du calcul de la canicule
docs(infra): mise à jour du guide d'installation
refactor(user): optimisation de la requête utilisateurs
test(region): ajout des tests pour le service région
chore(ci): mise à jour du pipeline CI/CD
```
