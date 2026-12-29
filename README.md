RELINK - Smart Community Resource Rescue Network

RELINK is a web application built for the NEXITH '26 hackathon. It connects local donors such as households, restaurants, and shops with nearby NGOs, schools, and shelters so surplus items are rescued and used instead of going to waste.

Problem

Every day, usable food, clothes, books, medical supplies, and electronics are wasted in one area while nearby schools, shelters, and families urgently need them. Coordinating donations manually is slow, and fulfilling a large request from multiple small donors is difficult to track.

Solution

RELINK simplifies resource rescue using smart matching, partial quantity pooling, distance calculation, and live delivery tracking.

Main Features

• Six Resource Categories: Supports Food, Clothes, Education, Medical and Hygiene, Electronics, and Shelter Essentials. Each category displays relevant fields (for example, cooking time and safe consumption window for food, or expiry dates for medical items).
• Partial Quantity Matching: Combines multiple smaller donations (such as 40, 35, and 25 notebooks) to fulfill a single larger request of 100 notebooks.
• Distance Calculation: Shows the distance in kilometers between the donor and the receiver using local location coordinates and GPS.
• Live Delivery Tracking: Tracks each item through every stage (Matched, Volunteer Assigned, Picked Up, In Transit, and Delivered) on a live map, secured with a 4-digit pickup PIN.
• Impact Dashboard: Displays total items rescued and estimated waste prevented across all categories.

Tech Stack

• Frontend: React, TypeScript, Tailwind CSS
• Maps and Charts: Leaflet (OpenStreetMap), Recharts
• Database and Authentication: Firebase Firestore, Firebase Auth

Setup Instructions

1. Clone the repository:bash
git clone https://github.com
cd relink-nexith26
Use code with caution.
2. Install the dependencies:bash
npm install
Use code with caution.
3. Firebase configuration keys
apiKey: "AIzaSyAcOECG7Wu2n-0jgCYnEwo8anoYJj4qAWE",
  authDomain: "relink123.firebaseapp.com",
  projectId: "relink123",
  storageBucket: "relink123.firebasestorage.app",
  messagingSenderId: "254155792976",
  appId: "1:254155792976:web:992fac525bb1e8ae25a755",
  measurementId: "G-XCXXBQX0KR"
Use code with caution.
4. Run the project locally:bash
npm run dev
Use code with caution.

Team (NEXITH '26)

• Mounish
• Guru Mahesh
• K Azadh
