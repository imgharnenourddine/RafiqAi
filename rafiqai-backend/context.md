# RafiqAI backend - contexte actuel

Derniere mise a jour: 2026-05-15.

## Vue generale
- Backend FastAPI pour RafiqAI, assistant vocal de lecture inclusif.
- Objectif produit: identifier l'utilisateur par voix/profil, scanner un livre, chercher dans une bibliotheque en ligne, lire/reprendre une session, repondre aux questions et piloter le frontend par commandes vocales.
- Stack: FastAPI, SQLAlchemy async, PostgreSQL/asyncpg, Alembic, Mistral, Tesseract OCR, httpx, jose/JWT, pytest.
- Routes branchees dans `app/main.py`: `/auth`, `/voice`, `/qa`, `/ocr`, `/library`, `/agent`, plus `/health`.
- La route `app/routers/health.py` existe mais n'est pas incluse; le health actif est defini directement dans `app/main.py`.

## Racine du projet
- `README.md`: demarrage minimal, installation, `.env`, `uvicorn`, `pytest`.
- `requirements.txt`: dependances Python verrouillees.
- `Dockerfile`: image Python 3.11 slim, installation Tesseract `ara`/`fra`, dependances systemes, lancement uvicorn.
- `docker-compose.yml`: services `api`, `postgres` et `pgadmin4`.
- `.env`: configuration locale runtime.
- `.env.example`: modele env, mais contient actuellement des valeurs qui ressemblent a de vrais secrets. Ne pas partager tel quel; remplacer par placeholders et faire rotation des secrets concernes si necessaire.
- `alembic.ini`, `alembic/`: configuration migrations.
- `scripts/create_tables.py`: cree les tables avec `Base.metadata.create_all`.
- `scripts/deploy.sh`: fichier vide pour l'instant.
- `.github/copilot-instructions.md`: checklist generee Copilot, encore remplie de commentaires et taches non terminees.
- `.venv/`, `__pycache__/`: artefacts locaux/generes, pas des sources applicatives.

## Application FastAPI
- `app/main.py`: cree l'app, ajoute CORS tres ouvert, inclut les routers, expose `/health`, appelle `create_tables()` au startup.
- `app/config.py`: charge `DATABASE_URL`, `MISTRAL_API_KEY`, `JWT_*`, `ALLOWED_ORIGINS`, `ENVIRONMENT` via `pydantic-settings`.
- `app/database.py`: engine SQLAlchemy async, `AsyncSessionLocal`, `Base`, dependance `get_db`, creation automatique des tables.
- `app/dependencies.py`: `get_current_user` decode un JWT Bearer avec `python-jose`.

## Donnees et modeles
- `User`: `first_name`, `mother_name`, `voice_signature` unique, `disability_type`, `language_preference`, `is_new_user`, timestamps.
- `ReadingSession`: `user_id`, `book_id`, `book_title`, chapitre, position, duree totale, langue, timestamps.
- `Conversation`: historique conversationnel par utilisateur, role, contenu, intent, langue, timestamp.
- Il n'y a pas encore de relation ORM explicite entre `User` et `ReadingSession`; `ReadingSession.user_id` est un entier indexe sans `ForeignKey`.
- Alembic contient une seule migration: creation de `conversations`. Les tables `users` et `reading_sessions` semblent creees par `create_tables()` plutot que par migrations initiales.

## Routers et API actuelle
- `GET /health`: retourne `{status: "ok", version: "1.0.0"}`.
- `GET /auth/questions`: questions d'identification vocales selon langue.
- `POST /auth/identify`: parse 3 reponses vocales via Mistral, cree/retrouve l'utilisateur, renvoie JWT, profil, message et commandes frontend.
- `POST /auth/answer-question`: parse une question onboarding a la fois, renvoie confirmations/auto-selection.
- `POST /auth/verify-token`: valide JWT, renvoie profil, derniere session, eventuel renouvellement de token.
- `POST /auth/logout`: met a jour `last_seen_at`.
- `POST /agent/command`: point central recommande pour commandes vocales structurees; detecte l'intent, execute l'action backend, renvoie `frontend_command` et reponse vocale.
- `POST /agent/wake`: demarre l'etat d'ecoute et charge le contexte utilisateur si disponible.
- `POST /agent/first-contact`: detecte la langue initiale.
- `POST /agent/select-language`: construit la reponse de selection langue.
- `GET /agent/status/{user_id}`: derniere session de lecture.
- `POST /voice/session/start`, `PUT /voice/session/{session_id}/update`, `GET /voice/session/resume/{user_id}`: gestion basique des sessions de lecture.
- `POST /voice/command`: detecte un intent simple via Mistral pour une commande texte.
- `GET/PUT /voice/preferences/{user_id}`: preferences en memoire seulement, non persistantes.
- `POST /qa/chat`, `/qa/command`, `/qa/simplify`: chat, detection de commande et simplification via Mistral.
- `POST /ocr/scan`: upload image `multipart/form-data`, validation type/taille, OCR Tesseract, extraction titre/auteur via Mistral, recherche livres.
- `GET /library/search`, `/popular`, `/book/{book_id}`, `/book/{book_id}/chapter/{chapter_num}`, `/categories`: bibliotheque Open Library + Gutendex/Gutenberg.
- `POST /library/bookmark`, `GET /library/bookmark/{user_id}/{book_id}`, `GET /library/recent/{user_id}`: sauvegarde/reprise progression.

## Services
- `AuthService`: parsing vocal avec prompts Mistral, normalisation de signature vocale, creation JWT, messages de bienvenue, commandes frontend d'onboarding.
- `MistralService`: client HTTP Mistral, detection d'intent, generation de reponse audio-friendly, chat avec historique en memoire par `session_id`, simplification.
- `AgentService`: orchestration principale en 3 temps: contexte utilisateur DB, detection intent Mistral, execution action locale, puis reponse router ou Mistral selon besoin.
- `LibraryService`: recherche parallele Open Library/Gutendex, cache memoire TTL 3600s, details, texte, chapitrage heuristique, signets/progression.
- `OCRService`: preprocessing PIL/Tesseract, extraction titre/auteur par Mistral, message vocal selon langue.

## Schemas Pydantic
- `schemas/auth.py`: demandes/reponses auth, questions, token, retry.
- `schemas/agent.py`: `AgentRequest`, `AgentAction`, `AgentResponse`.
- `schemas/qa.py`: chat, detection commande, simplification.
- `schemas/ocr.py`: scan et livres trouves.
- `schemas/library.py`: livres, details, chapitre, bookmarks.
- `schemas/session.py`: schemas session partiellement separes du router voice.

## Tests
- `tests/test_health.py`: couvre `/health`.
- `tests/test_auth.py`: couvre questions, inscription, utilisateur existant, reponses incompletes, verification token avec DB et Mistral mockes.
- Les tests actuels ne couvrent pas encore `/agent`, `/voice`, `/ocr`, `/library`, `/qa`.

## Etat fonctionnel
- Le backend expose deja une API riche et structuree pour le MVP.
- L'agent central `/agent/command` est plus moderne que les anciens endpoints frontend documentes dans `rafiqai-frontend/project.md`.
- La bibliotheque et l'OCR dependent du reseau et de Mistral/Tesseract; les erreurs externes sont parfois avalees et retournees sous forme vide.
- Les textes darija/arabe/francais sont presents, mais plusieurs chaines sont encodees en mojibake dans le code source.
- CORS autorise tout (`allow_origins=["*"]`), meme si `ALLOWED_ORIGINS` existe dans settings.
- Les preferences vocales sont stockees en memoire dans `voice.py`; elles disparaissent au redemarrage.
- `create_tables()` au startup melange creation automatique et Alembic; il faudra choisir une strategie de schema unique avant production.

## Contrat backend reel a utiliser par le frontend
- Base URL actuelle sans prefix `/api`: `http://localhost:8000`.
- Commande vocale texte/orchestration: `POST /agent/command`.
- Wake/listening: `POST /agent/wake`.
- Auth vocale: `GET /auth/questions`, `POST /auth/identify`, `POST /auth/answer-question`, `POST /auth/verify-token`.
- OCR scan livre: `POST /ocr/scan` avec champ `image`, `language`, `disability_type`.
- Recherche bibliotheque: `GET /library/search?q=...&language=...`.
- Chapitre: `GET /library/book/{book_id}/chapter/{chapter_num}?source=...`.
- QA: `POST /qa/chat`, `POST /qa/simplify`.
- Sessions: `POST /voice/session/start`, `PUT /voice/session/{id}/update`, `GET /voice/session/resume/{user_id}`.

## Priorites techniques recommandees
- Nettoyer `.env.example` et faire rotation des secrets exposes.
- Corriger l'encodage des chaines arabe/francais/darija.
- Aligner le frontend sur les routes reelles du backend et supprimer l'ancien prefix `/api`.
- Ajouter migrations Alembic pour `users` et `reading_sessions`.
- Persister les preferences utilisateur au lieu du store memoire.
- Ajouter tests pour agent, OCR validation, library service avec mocks httpx, et sessions.
- Utiliser `ALLOWED_ORIGINS` dans CORS au lieu de `*`.
