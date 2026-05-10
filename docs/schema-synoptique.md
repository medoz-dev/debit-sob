# Schéma Synoptique Global du Système - Inventaire Pro

Ce document présente l'architecture technique complète et le circuit d'information réel de l'application, détaillant les ponts entre l'authentification, la base de données et les modules d'administration utilisateur.

## 1. Le Schéma Synoptique (Code Mermaid)

```mermaid
graph TD
    %% Configuration des styles académiques (Noir & Blanc épuré)
    classDef cloud fill:#ffffff,stroke:#000000,stroke-width:4px,font-size:18px,font-weight:black;
    classDef gate fill:#ffffff,stroke:#ff0000,stroke-width:3px,font-size:16px,font-weight:bold;
    classDef ui fill:#ffffff,stroke:#000000,stroke-width:2px,font-size:16px;
    classDef admin fill:#f2f2f2,stroke:#000000,stroke-width:3px,font-size:16px,font-weight:bold;
    classDef process fill:#f2f2f2,stroke:#000000,stroke-width:2px,font-size:14px;
    classDef data fill:#ffffff,stroke:#000000,stroke-dasharray: 5 5,font-size:14px;

    %% --- ACTEUR INITIAL ---
    SYS_ADMIN["ADMINISTRATEUR SYSTÈME"] -->|"CRÉATION DES COMPTES<br/>(Attribution de l'UID)"| DB

    %% --- 1. PHASE D'AUTHENTIFICATION ---
    START["ACCÈS : https://inventaire-pro.xyz"] --> LOGIN["LOGIN : EMAIL + MOT DE PASSE"]
    LOGIN --> AUTH_VAL{"FIREBASE AUTH<br/>(Identity Platform)"}
    
    %% --- LE PONT TECHNIQUE : TRANSMISSION DE L'UID ---
    AUTH_VAL -- "Succès : Transmission de l'UID" --> COLL_USERS

    %% --- 2. CONTRÔLE D'ACCÈS (GATEKEEPER) ---
    subgraph GATE["LOGIQUE DE SÉCURITÉ & CONTRÔLE D'ACCÈS"]
        direction TB
        COND_A["TENTATIVES : security.failedAttempts < 5 ?<br/>(isLocked == false)"]
        COND_B["ABONNEMENT : fin_abonnement > Date.now() ?"]
    end

    COLL_USERS -- "Extraction des paramètres de sécurité" --> GATE
    GATE -- "Conditions Non Respectées" --> BLOCKED["ACCÈS BLOQUÉ<br/>(Page de restriction / Contact Admin)"]
    GATE -- "Conditions Validées" --> PRO_SPACE["ACCÈS AUTORISÉ : ESPACE PRO"]

    %% --- 3. ARCHITECTURE CLOUD FIRESTORE ---
    subgraph DB["CLOUD FIRESTORE (Base de Données)"]
        direction TB
        COLL_USERS["COLLECTION : UTILISATEURS<br/>(uid, raison_sociale, fin_abonnement, security)"]
        COLL_MGR["COLLECTION : GÉRANTS<br/>(id_gerant, nom_complet, telephone)"]
        COLL_DRINKS["COLLECTION : BOISSONS<br/>(libelle_boisson, prix, categorie, trous)"]
        COLL_HIST["COLLECTION : ARCHIVES<br/>(verif_id, date, id_gerant, bilan_financier)"]
    end

    %% --- 4. FLUX OPÉRATIONNELS (INTERFACE UTILISATEUR) ---
    subgraph UI["INTERFACE DE GESTION (DASHBOARD)"]
        INV_UI["SAISIE INVENTAIRE<br/>(Stock & Arrivages)"]
        HIST_UI["CONSULTATION ARCHIVES<br/>(Restitution Rapports Certifiés)"]

        subgraph INT_ADMIN["MODULE ADMINISTRATION INTERNE"]
            MGR_UI["GESTION DU PERSONNEL<br/>(Enregistrement des gérants)"]
            CAT_UI["GESTION DU CATALOGUE<br/>(Désignations & Tarifs)"]
        end
    end

    %% --- LIAISONS ET SYNCHRONISATION ---
    PRO_SPACE --> UI
    MGR_UI <-->|"SYNCHRONISATION TEMPS RÉEL"| COLL_MGR
    CAT_UI <-->|"SYNCHRONISATION TEMPS RÉEL"| COLL_DRINKS
    INV_UI <-->|"LECTURE DES DONNÉES PARAMÉTRÉES"| INT_ADMIN
    INV_UI -->|"FLUX PUSH : Bilan lié à l'ID Gérant"| COLL_HIST
    COLL_HIST ===>|"FLUX PULL : Restitution des données"| HIST_UI

    %% --- 5. VÉRIFICATION EXTERNE ---
    PUBLIC["PUBLIC / VÉRIFICATEUR EXTERNE"] --> VERIF["PORTAIL PUBLIC VERIF-ID"]
    VERIF -.->|"INTERROGATION VIA verif_id"| COLL_HIST
    COLL_HIST -.->|"PREUVE D'AUTHENTICITÉ"| VERIF

    %% Application des styles
    class DB cloud;
    class AUTH_VAL,GATE,BLOCKED gate;
    class PRO_SPACE,UI,INV_UI,HIST_UI,VERIF ui;
    class INT_ADMIN,MGR_UI,CAT_UI admin;
    class START,LOGIN,SYS_ADMIN process;
    class COLL_USERS,COLL_MGR,COLL_DRINKS,COLL_HIST data;
```

---

## 2. Explication Technique du Circuit (Commentaire de Soutenance)

*Messieurs les membres du jury, voici le circuit rigoureux de l'information au sein de mon application. Chaque étape est une garantie de sécurité et de traçabilité.*

### **I. L'Initialisation par l'Administrateur Système**
Le flux part de l'**Administrateur Système**. C'est lui qui crée le document de l'utilisateur dans le Cloud et lui attribue ses droits initiaux. Sans cette inscription préalable, aucune connexion n'est possible.

### **II. L'Authentification et le Pont UID**
L'utilisateur saisit ses identifiants. **Firebase Auth** valide l'identité. Une fois validée, le système génère un **UID (User ID)**. Ce code est le pont technique : il permet à l'application de savoir exactement quel document lire dans la collection **UTILISATEURS** du Cloud Firestore pour charger les paramètres de l'établissement.

### **III. Le Gatekeeper (Le Contrôle de Sécurité)**
Dès que l'UID est transmis, le système interroge les propriétés réelles du compte :
1.  **`security.failedAttempts`** : Si l'utilisateur a échoué trop de fois (paramètre `isLocked`), l'accès est coupé.
2.  **`fin_abonnement`** : Le système compare cette date à la date du jour.
Si l'une de ces conditions est invalide, le flux est dérouté vers une page de blocage.

### **IV. Le Module d'Administration Interne**
Une fois dans l'Espace Pro, l'utilisateur gère ses propres paramètres via le **Module d'Administration Interne**. 
*   **Gestion du Personnel** : Il enregistre ses gérants. Chaque profil possède un **ID unique**. 
*   **Gestion du Catalogue** : Il définit ses désignations de boissons et ses prix. 
Ces deux sous-modules sont en **synchronisation bidirectionnelle temps réel** avec les collections Cloud correspondantes.

### **V. Flux Opérationnel et Archivage**
Le module d'inventaire utilise les données paramétrées dans l'administration (prix et gérants). Lors de la validation, un flux **PUSH** enregistre le bilan définitif dans les **Archives**, lié de manière indélébile à l'identité du gérant responsable.

### **VI. Restitution et Certification VERIF-ID**
L'utilisateur consulte ses rapports via un flux **PULL**. Enfin, le **Portail VERIF-ID** permet à un tiers de vérifier l'authenticité d'un rapport papier en interrogeant directement l'archive numérique originale via son ID unique, rendant toute falsification impossible.
