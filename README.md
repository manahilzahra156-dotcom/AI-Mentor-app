\# AI Mentor



AI Mentor is an adaptive learning mobile application designed to help students understand academic concepts through personalized AI assistance, learning resources, practice activities, quizzes, and progress tracking.



The long-term goal is to make AI Mentor an \*\*offline-first learning application\*\*, with on-device AI and optional cloud synchronization.



\## 1. Technology Stack



\### Mobile Application

\- React Native

\- Expo SDK 57

\- TypeScript

\- Expo Router



\### Backend (Current)

\- Node.js

\- Express.js

\- SQLite

\- bcryptjs for password hashing

\- JSON Web Tokens (JWT) for authentication

\- Google Gemini API for AI responses



\### Planned Technologies

\- Supabase Authentication

\- Supabase PostgreSQL database

\- llama.cpp through `llama.rn`

\- GGUF language models

\- Local SQLite storage and cloud synchronization



\## 2. Application Screens



The current application contains the following screens:



| Screen | Purpose |

|---|---|

| Home | Main learning dashboard |

| Explore | Explore learning content |

| Topics | Access learning topics |

| Practice | Practice activities |

| Progress | View learning progress |

| Profile | User profile and settings |

| AI Mentor | Interact with the AI assistant |

| Login/Register | User authentication |



\## 3. Implemented Functionality



The current development version includes:



\- User registration and login.

\- Password hashing using bcryptjs.

\- JWT-based authentication.

\- Secure token storage using an authentication storage service.

\- Protected AI chat endpoint.

\- Google Gemini API integration.

\- Backend input validation.

\- Rate limiting.

\- Generic error handling.

\- SQLite database for user account records.

\- React Native mobile interface and tab navigation.



\## 4. Current Architecture



The mobile application communicates with an Express backend.



The backend handles authentication and AI chat requests. User account information is stored in SQLite, while Gemini generates AI responses.



\## 5. Planned Offline-First Architecture



The final application aims to support learning and AI assistance without requiring a continuous internet connection.



\### Offline Functionality

\- On-device AI chat using a GGUF language model.

\- Locally available subjects and learning materials.

\- Practice activities and quizzes.

\- Local progress tracking.

\- SQLite storage for learning data and conversations.



\### Online Functionality

\- Supabase Authentication.

\- Cloud user profiles.

\- PostgreSQL storage.

\- Synchronization of learning progress.

\- Optional Gemini API fallback.



\### Target Architecture



Mobile Application (React Native + Expo)



\- Local AI: llama.rn / llama.cpp

\- Local Database: SQLite

\- Cloud Authentication: Supabase Auth

\- Cloud Database: Supabase PostgreSQL

\- Optional Online AI: Google Gemini



\## 6. Database Plan



\### Existing SQLite Database



The current backend database contains a `users` table:



| Column | Description |

|---|---|

| id | Unique user ID |

| email | User email |

| password\_hash | Hashed password |

| created\_at | Account creation timestamp |



\### Planned Cloud Database



The Supabase database is expected to include:



\- profiles

\- subjects

\- topics

\- lessons

\- quizzes

\- quiz\_questions

\- quiz\_attempts

\- knowledge\_progress

\- conversations

\- messages

\- study\_sessions



Supabase Row Level Security (RLS) will be used to protect user-specific records.



\## 7. Security



Current security measures:

\- Password hashing.

\- JWT authentication.

\- Protected chat endpoint.

\- Input validation.

\- Rate limiting.

\- Environment variables for API credentials.

\- Authentication token storage.



Planned improvements:

\- Supabase Row Level Security.

\- Secure session management.

\- HTTPS for production communication.

\- Improved synchronization security.



\## 8. Development Setup



\### Requirements

\- Node.js

\- npm

\- Expo-compatible Android device

\- Expo Go for current JavaScript development

\- Git



\### Install Dependencies



```bash

npm install

```



\### Start the Mobile Application



```bash

npx expo start

```



\### Start the Backend



```bash

npx tsx backend/server.ts

```



Configure the required environment variables in a private `.env` file. Never commit API keys or secrets.



For physical-device testing, configure the backend URL to use the computer's reachable local network IP address.



\## 9. Development Roadmap



1\. Complete and stabilize existing mobile screens.

2\. Restore and maintain project documentation.

3\. Create a Git checkpoint of the working Gemini version.

4\. Integrate Supabase Authentication.

5\. Design the Supabase PostgreSQL database and RLS policies.

6\. Implement local learning data storage.

7\. Implement offline-to-online synchronization.

8\. Prepare an Android development build.

9\. Integrate llama.rn and a compatible GGUF model.

10\. Test offline AI chat on physical Android devices.

11\. Implement online fallback and error handling.

12\. Perform performance, security, and usability testing.



\## 10. Project Goal



AI Mentor aims to become an adaptive, offline-first educational platform that combines personalized AI assistance with structured learning, practice, assessment, and progress tracking.



Its central learning cycle is:



\*\*Learn → Practice → Evaluate → Track Progress → Identify Weak Areas → Recommend Learning → Repeat.\*\*



The objective is to provide accessible AI-powered education while minimizing dependence on paid AI hosting services."# AI-Mentor-app" 
