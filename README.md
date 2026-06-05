# 📚 RafiqAI

### L’application IA inclusive qui transforme les pages silencieuses en mondes parlants

> **Lire, comprendre et interagir avec n’importe quel livre grâce à la voix et à l’intelligence artificielle.**





\

**Intelligence artificielle · Accessibilité · Lecture vocale · Darija · Arabe · Français**

---

## 📖 Table des matières

* [Présentation](#-présentation)
* [Contexte et problématique](#-contexte-et-problématique)
* [Notre solution](#-notre-solution)
* [Utilisateurs concernés](#-utilisateurs-concernés)
* [Fonctionnalités principales](#-fonctionnalités-principales)
* [Fonctionnement de RafiqAI](#-fonctionnement-de-rafiqai)
* [Architecture technique](#-architecture-technique)
* [Stack technologique](#-stack-technologique)
* [Structure du projet](#-structure-du-projet)
* [Installation](#-installation)
* [Variables d’environnement](#-variables-denvironnement)
* [Lancement avec Docker](#-lancement-avec-docker)
* [Sécurité](#-sécurité)
* [Roadmap](#-roadmap)
* [Équipe](#-équipe)

---

## 💡 Présentation

**RafiqAI** est une application mobile inclusive utilisant l’intelligence artificielle pour rendre les livres et les documents imprimés accessibles aux personnes rencontrant des difficultés de lecture.

L’application permet à l’utilisateur de pointer la caméra de son téléphone vers une page physique. Le texte est ensuite détecté, analysé et lu à voix haute.

RafiqAI ne se limite pas à lire un texte. L’application agit comme un véritable compagnon intelligent capable de :

* comprendre le contenu d’un livre ;
* répondre aux questions de l’utilisateur ;
* simplifier les passages difficiles ;
* mémoriser la progression de lecture ;
* s’adapter automatiquement aux besoins de chaque utilisateur ;
* fonctionner en **Darija**, en **arabe** et en **français**.

Le mot **Rafiq** signifie *compagnon*. Ce nom représente la vision du projet : offrir à chaque utilisateur un compagnon de lecture disponible à tout moment.

---

## 🌍 Contexte et problématique

Au Maroc, une partie importante de la population rencontre encore des difficultés pour accéder aux contenus écrits.

Les personnes malvoyantes, aveugles, dyslexiques ou analphabètes peuvent être exclues de la lecture autonome.

### Quelques difficultés quotidiennes

| Problème                                                             | Conséquence                                                |
| -------------------------------------------------------------------- | ---------------------------------------------------------- |
| Un livre imprimé ne peut pas être lu seul                            | Dépendance envers une autre personne                       |
| Les lettres peuvent être difficiles à identifier                     | Difficulté de compréhension pour les personnes dyslexiques |
| Les solutions existantes sont rarement adaptées au contexte marocain | Faible support de la Darija et de l’arabe                  |
| La lecture humaine n’est pas disponible en permanence                | Accès limité aux livres et documents                       |
| Les outils traditionnels lisent sans expliquer                       | Difficulté à comprendre les passages complexes             |

Dans le contexte de **Rabat, Capitale mondiale du livre 2026**, RafiqAI souhaite contribuer à rendre la lecture accessible à chaque Marocain, indépendamment de son niveau de lecture ou de son handicap.

---

## 🎯 Notre solution

RafiqAI transforme un smartphone en bibliothèque vocale intelligente.

L’utilisateur peut scanner une page, écouter son contenu, poser des questions et recevoir des explications adaptées à son niveau de compréhension.

```text
Livre physique
      ↓
Caméra du smartphone
      ↓
Détection et extraction du texte
      ↓
Analyse par l’intelligence artificielle
      ↓
Lecture vocale, simplification et questions-réponses
```

L’objectif principal est de permettre une expérience de lecture :

* autonome ;
* inclusive ;
* naturelle ;
* personnalisée ;
* disponible 24h/24 ;
* adaptée au contexte linguistique marocain.

---

## 👥 Utilisateurs concernés

RafiqAI est principalement destiné aux personnes suivantes :

### Personnes malvoyantes ou aveugles

L’application lit les pages physiques à voix haute et permet une navigation principalement vocale.

### Personnes dyslexiques

RafiqAI peut reformuler et simplifier automatiquement les passages difficiles à comprendre.

### Personnes analphabètes

L’application permet d’accéder au contenu d’un livre ou d’un document sans devoir lire directement le texte.

### Personnes âgées

L’interface vocale et les commandes simplifiées facilitent l’accès aux documents écrits.

### Étudiants et lecteurs

RafiqAI permet également de poser des questions sur le contenu, d’obtenir des résumés et de reprendre une lecture interrompue.

---

## ⚙️ Fonctionnalités principales

### 📷 1. Scan de livres physiques

L’utilisateur pointe la caméra de son smartphone vers une page.

RafiqAI détecte le texte présent sur l’image, l’extrait et le prépare pour la lecture.

```text
Caméra → Capture → Détection du texte → Analyse → Lecture
```

---

### 🔊 2. Lecture vocale intelligente

L’application lit le contenu détecté à voix haute.

Langues prises en charge :

* Darija ;
* arabe ;
* français.

La lecture peut être contrôlée par des commandes vocales telles que :

```text
« Commence la lecture »
« Arrête »
« Continue »
« Répète le dernier paragraphe »
« Lis plus lentement »
```

---

### 🎙️ 3. Activation et contrôle vocal

RafiqAI peut être contrôlé principalement par la voix afin de réduire la dépendance à l’écran tactile.

L’utilisateur peut demander à l’assistant de :

* commencer ou arrêter la lecture ;
* changer la langue ;
* répéter un passage ;
* expliquer un paragraphe ;
* poser une question sur le livre ;
* reprendre la lecture précédente.

---

### 🧠 4. Agent IA conversationnel

Grâce à l’intégration de **Mistral AI**, RafiqAI comprend les questions de l’utilisateur et fournit des réponses liées au contenu du livre.

Exemples :

```text
« Explique-moi ce paragraphe simplement. »

« Qui est le personnage principal ? »

« Résume-moi cette page. »

« Que signifie ce mot ? »

« Traduis ce passage en Darija. »
```

---

### ❓ 5. Questions-réponses intelligentes

L’utilisateur peut poser vocalement des questions concernant le contenu lu.

L’agent utilise le texte extrait comme contexte afin de fournir une réponse pertinente.

```text
Texte extrait
      +
Question de l’utilisateur
      ↓
Agent Mistral
      ↓
Réponse contextualisée
```

---

### ✨ 6. Simplification automatique

Lorsque le contenu est complexe, RafiqAI peut le reformuler avec un vocabulaire plus simple.

Cette fonctionnalité est particulièrement utile pour :

* les personnes dyslexiques ;
* les enfants ;
* les personnes apprenant une langue ;
* les utilisateurs ayant des difficultés de compréhension.

---

### 🧩 7. Profil automatique

Lors de la première utilisation, l’agent pose quelques questions vocales afin de comprendre les besoins de l’utilisateur.

Il peut ensuite adapter automatiquement :

* la langue principale ;
* la vitesse de lecture ;
* le niveau de simplification ;
* la taille des éléments de l’interface ;
* les préférences vocales ;
* le type d’assistance proposé.

---

### 💾 8. Mémoire personnalisée

RafiqAI conserve les préférences et la progression de l’utilisateur.

L’application peut mémoriser :

* le dernier livre consulté ;
* la dernière page lue ;
* la langue préférée ;
* la vitesse de lecture ;
* l’historique des questions ;
* les préférences d’accessibilité.

---

### 🌐 9. Bibliothèque en ligne

En plus des livres physiques, RafiqAI permet d’accéder à une bibliothèque numérique contenant des livres disponibles en ligne.

L’utilisateur peut rechercher, sélectionner et écouter un livre directement depuis l’application.

---

## 🔄 Fonctionnement de RafiqAI

### Scénario principal

```text
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
ÉTAPE 1 — LANCEMENT DE L’APPLICATION
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

L’utilisateur ouvre RafiqAI
        ↓
L’application charge son profil et ses préférences
        ↓
L’assistant vocal accueille l’utilisateur

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
ÉTAPE 2 — SCAN D’UNE PAGE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

L’utilisateur pointe la caméra vers une page
        ↓
La page est capturée
        ↓
Le texte est extrait grâce à l’OCR
        ↓
La langue du texte est détectée

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
ÉTAPE 3 — ANALYSE INTELLIGENTE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Le backend reçoit le texte
        ↓
Le contenu est nettoyé et structuré
        ↓
L’agent IA analyse le contexte
        ↓
Une version adaptée est préparée

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
ÉTAPE 4 — LECTURE VOCALE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Le texte est transformé en audio
        ↓
L’application lit la page à voix haute
        ↓
L’utilisateur peut contrôler la lecture vocalement

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
ÉTAPE 5 — INTERACTION AVEC L’AGENT
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

L’utilisateur pose une question
        ↓
L’agent analyse la question et le contenu du livre
        ↓
Une réponse adaptée est générée
        ↓
La réponse est lue à voix haute

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
ÉTAPE 6 — SAUVEGARDE DE LA PROGRESSION
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

La progression est enregistrée
        ↓
L’utilisateur peut reprendre la lecture plus tard
```

---

## 🏗️ Architecture technique

```text
┌─────────────────────────────────────────────────────┐
│                 APPLICATION MOBILE                  │
│             React Native + Expo + TypeScript        │
│                                                     │
│  Caméra · Interface vocale · Bibliothèque · Profil │
└────────────────────────┬────────────────────────────┘
                         │
                         │ Requêtes HTTP / API REST
                         ▼
┌─────────────────────────────────────────────────────┐
│                   BACKEND FASTAPI                   │
│                                                     │
│  Authentification · Livres · Profils · Mémoire     │
│  OCR · Langues · Questions-réponses · Services IA  │
└───────────────┬───────────────────────┬─────────────┘
                │                       │
                ▼                       ▼
┌─────────────────────────┐   ┌───────────────────────┐
│       MISTRAL AI        │   │   SERVICES VOCAUX    │
│                         │   │                       │
│ Compréhension du texte  │   │ Speech-to-Text       │
│ Questions-réponses      │   │ Text-to-Speech       │
│ Résumé et simplification│   │ Commandes vocales     │
└─────────────────────────┘   └───────────────────────┘
                │
                ▼
┌─────────────────────────────────────────────────────┐
│             BASE DE DONNÉES POSTGRESQL              │
│                                                     │
│ Utilisateurs · Préférences · Livres · Progression  │
└─────────────────────────────────────────────────────┘
```

---

## 🛠️ Stack technologique

| Couche             | Technologie   | Utilisation                                    |
| ------------------ | ------------- | ---------------------------------------------- |
| Application mobile | React Native  | Développement mobile Android et iOS            |
| Framework mobile   | Expo          | Développement, test et déploiement mobile      |
| Langage frontend   | TypeScript    | Développement sécurisé et maintenable          |
| Backend            | FastAPI       | Création de l’API REST                         |
| Langage backend    | Python        | Services métier et intelligence artificielle   |
| Agent IA           | Mistral AI    | Questions-réponses, résumé et simplification   |
| OCR                | Tesseract OCR | Extraction du texte depuis les images          |
| Base de données    | PostgreSQL    | Stockage des utilisateurs et de la progression |
| Migrations         | Alembic       | Gestion des versions de la base de données     |
| Conteneurisation   | Docker        | Déploiement stable et reproductible            |
| Cloud              | AWS           | Hébergement et disponibilité du backend        |
| Tests              | Pytest        | Tests du backend                               |

---

## 📁 Structure du projet

```text
RafiqAi/
│
├── README.md
├── .gitignore
│
├── RafiqAI/                        # Application mobile React Native / Expo
│   ├── App.tsx                     # Point d’entrée principal
│   ├── app.json                    # Configuration Expo
│   ├── eas.json                    # Configuration Expo Application Services
│   ├── babel.config.js
│   ├── metro.config.js
│   ├── package.json
│   ├── package-lock.json
│   ├── tsconfig.json
│   │
│   └── src/
│       ├── components/             # Composants réutilisables
│       ├── screens/                # Écrans de l’application
│       ├── services/               # Communication avec l’API
│       ├── hooks/                  # Hooks personnalisés
│       ├── navigation/             # Navigation mobile
│       └── utils/                  # Fonctions utilitaires
│
└── rafiqai-backend/                # API FastAPI
    ├── app/
    │   ├── main.py                 # Point d’entrée FastAPI
    │   ├── config.py               # Configuration de l’application
    │   ├── database.py             # Connexion à la base de données
    │   ├── dependencies.py         # Dépendances FastAPI
    │   ├── language.py             # Gestion des langues
    │   │
    │   ├── models/                 # Modèles de données
    │   ├── schemas/                # Schémas Pydantic
    │   ├── routers/                # Endpoints API
    │   └── services/               # Services métier et IA
    │
    ├── alembic/                    # Migrations de la base de données
    ├── scripts/                    # Scripts utilitaires
    ├── tests/                      # Tests automatisés
    ├── tessdata/                   # Données linguistiques OCR
    ├── Dockerfile
    ├── docker-compose.yml
    ├── requirements.txt
    ├── alembic.ini
    └── .env.example
```

---

## 🚀 Installation

### Prérequis

Avant de lancer le projet, installez :

* Git ;
* Node.js 18 ou supérieur ;
* npm ;
* Python 3.10 ou supérieur ;
* Docker et Docker Compose ;
* Expo Go sur un smartphone ;
* PostgreSQL ou un service PostgreSQL cloud ;
* une clé API Mistral.

---

### 1. Cloner le dépôt

```bash
git clone git@github.com:imgharnenourddine/RafiqAi.git
cd RafiqAi
```

---

### 2. Configurer le backend

```bash
cd rafiqai-backend
```

Créer un environnement virtuel :

#### Windows

```bash
python -m venv venv
venv\Scripts\activate
```

#### Linux ou macOS

```bash
python3 -m venv venv
source venv/bin/activate
```

Installer les dépendances :

```bash
pip install -r requirements.txt
```

Créer le fichier d’environnement :

```bash
cp .env.example .env
```

Sous Windows CMD :

```cmd
copy .env.example .env
```

Exécuter les migrations :

```bash
alembic upgrade head
```

Lancer l’API :

```bash
uvicorn app.main:app --reload
```

L’API sera disponible sur :

```text
http://localhost:8000
```

Documentation Swagger :

```text
http://localhost:8000/docs
```

---

### 3. Configurer l’application mobile

Depuis la racine du projet :

```bash
cd RafiqAI
npm install
```

Lancer Expo :

```bash
npx expo start
```

Ensuite :

* scannez le QR code avec Expo Go ;
* ou lancez l’application sur un émulateur Android ;
* ou utilisez un simulateur iOS.

---

## 🔐 Variables d’environnement

Créez le fichier suivant :

```text
rafiqai-backend/.env
```

Exemple de configuration :

```env
# Application
APP_NAME=RafiqAI
APP_ENV=development
DEBUG=true

# Backend
HOST=0.0.0.0
PORT=8000

# Base de données
DATABASE_URL=postgresql://YOUR_USERNAME:YOUR_PASSWORD@YOUR_HOST:YOUR_PORT/YOUR_DATABASE

# Sécurité
SECRET_KEY=replace_with_a_secure_random_secret
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60

# Mistral AI
MISTRAL_API_KEY=your_mistral_api_key
MISTRAL_MODEL=mistral-large-latest

# OCR
TESSDATA_PREFIX=./tessdata

# Langues
DEFAULT_LANGUAGE=fr
SUPPORTED_LANGUAGES=fr,ar,darija

# AWS
AWS_ACCESS_KEY_ID=your_aws_access_key
AWS_SECRET_ACCESS_KEY=your_aws_secret_key
AWS_REGION=your_aws_region
```

> Ne publiez jamais le fichier `.env`, les clés API, les mots de passe ou les informations de connexion à la base de données.

Le fichier `.env.example` doit uniquement contenir des valeurs fictives.

---

## 🐳 Lancement avec Docker

Depuis le dossier backend :

```bash
cd rafiqai-backend
docker compose up --build
```

Pour arrêter les conteneurs :

```bash
docker compose down
```

Pour afficher les logs :

```bash
docker compose logs -f
```

---

## 🔒 Sécurité

Les informations sensibles ne doivent jamais être enregistrées dans le dépôt GitHub.

Les éléments suivants doivent rester dans le fichier `.env` local :

* mots de passe PostgreSQL ;
* clés API Mistral ;
* clés AWS ;
* secrets JWT ;
* identifiants de services cloud.

Le fichier `.gitignore` doit contenir au minimum :

```gitignore
.env
.env.*
!.env.example

node_modules/
__pycache__/
venv/
.venv/

*.log
.expo/
```

Si un secret a été ajouté accidentellement dans un commit, il doit être supprimé de l’historique Git et immédiatement régénéré depuis le service concerné.

---

## 🧪 Tests

Pour lancer les tests du backend :

```bash
cd rafiqai-backend
pytest
```

Pour afficher plus de détails :

```bash
pytest -v
```

---

## 🗺️ Roadmap

### Version actuelle

* [x] Application mobile React Native et Expo
* [x] Backend FastAPI
* [x] Scan de pages physiques
* [x] Extraction du texte
* [x] Lecture vocale
* [x] Support de plusieurs langues
* [x] Agent IA conversationnel
* [x] Questions-réponses sur le contenu
* [x] Mémoire de progression
* [x] Conteneurisation Docker

### Prochaines améliorations

* [ ] Améliorer la reconnaissance de la Darija
* [ ] Ajouter davantage de voix naturelles
* [ ] Permettre une utilisation hors connexion
* [ ] Ajouter la reconnaissance automatique des chapitres
* [ ] Créer une bibliothèque communautaire
* [ ] Ajouter des résumés audio automatiques
* [ ] Améliorer la détection des pages mal éclairées
* [ ] Ajouter un mode spécialement adapté aux enfants
* [ ] Ajouter un tableau de bord pour les associations
* [ ] Publier l’application sur Google Play et App Store

---

## 🌱 Impact social

RafiqAI cherche à utiliser l’intelligence artificielle pour répondre à un véritable besoin social.

Le projet contribue à :

* réduire l’exclusion liée à la lecture ;
* améliorer l’autonomie des personnes handicapées ;
* faciliter l’accès à l’éducation ;
* valoriser la Darija et l’arabe dans les solutions technologiques ;
* rendre les livres physiques accessibles à davantage de personnes ;
* promouvoir une intelligence artificielle inclusive.

---

## 👨‍💻 Équipe

| Membre                    | Spécialité                             |
| ------------------------- | -------------------------------------- |
| **IMGHARN Noureddine**    | Big Data & Cloud Computing Engineering |
| **Ed Deryouch Mohamed**   | Software Engineering                   |
| **BENYAMNA Mohammed**     | Big Data & Cloud Computing Engineering |
| **Abou El Jihad Youssef** | Software Engineering                   |
| **EZ-ZAHERY Ahmed Amine** | Software Engineering                   |

Tous les membres de l’équipe sont étudiants à **ENSET Mohammedia**.

---

## 🤝 Contribution

Les contributions permettant d’améliorer l’accessibilité, la reconnaissance linguistique, l’expérience utilisateur ou les fonctionnalités IA sont les bienvenues.

Pour contribuer :

```bash
git checkout -b feature/nom-de-la-fonctionnalite
git add .
git commit -m "feat: ajout de la fonctionnalité"
git push origin feature/nom-de-la-fonctionnalite
```

Créez ensuite une Pull Request vers la branche `main`.

---

## 📄 Licence

Ce projet a été développé dans un cadre académique et social.

Les conditions de réutilisation et de distribution seront précisées dans une prochaine version.

---

## 📚 RafiqAI

### Un livre. Une caméra. Une voix. Un monde accessible.

```text
Pages physiques
      ↓
Intelligence artificielle
      ↓
Lecture · Compréhension · Autonomie
```

**React Native · FastAPI · Mistral AI · Docker · AWS**
