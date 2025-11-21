import { StyleConfig } from './types';

// Strict instruction to preserve facial identity
const IDENTITY_PROMPT = "Generate a high-quality photorealistic image of the EXACT SAME person provided in the input image. It is CRITICAL to preserve 100% of the facial features, identity, skin tone, and structure. Do not alter the face. Front view facing camera.";

export const STYLES: StyleConfig[] = [
  { 
    id: 'astronaut', 
    name: 'Astronaut', 
    prompt: `${IDENTITY_PROMPT} The person is dressed as a brave Astronaut wearing a white high-tech space suit, floating in zero gravity with a view of planet Earth in the background. Cinematic lighting, highly detailed.`,
    color: 'bg-blue-500'
  },
  { 
    id: 'chef', 
    name: 'Master Chef', 
    prompt: `${IDENTITY_PROMPT} The person is a Master Chef in a professional kitchen, wearing a white chef coat and hat, holding a delicious gourmet dish. Warm lighting, culinary atmosphere.`,
    color: 'bg-slate-500'
  },
  { 
    id: 'doctor', 
    name: 'Doctor', 
    prompt: `${IDENTITY_PROMPT} The person is a professional Medical Doctor wearing a white coat and stethoscope, standing confidently in a modern hospital corridor. Bright, trustworthy.`,
    color: 'bg-teal-500'
  },
  { 
    id: 'firefighter', 
    name: 'Firefighter', 
    prompt: `${IDENTITY_PROMPT} The person is a heroic Firefighter in full protective gear, holding a helmet under their arm, standing in front of a fire truck. Dramatic lighting, smoke, courage.`,
    color: 'bg-red-500'
  },
  { 
    id: 'pilot', 
    name: 'Airline Pilot', 
    prompt: `${IDENTITY_PROMPT} The person is a confident Airline Pilot in a navy blue uniform with a captain's hat, sitting in the cockpit of a jet plane. Golden hour lighting, professional.`,
    color: 'bg-indigo-500'
  },
  { 
    id: 'police', 
    name: 'Detective', 
    prompt: `${IDENTITY_PROMPT} The person is a tough Police Detective in a leather jacket, standing in a rainy city street at night with neon signs reflecting. Noir atmosphere, mystery.`,
    color: 'bg-cyan-600'
  },
  { 
    id: 'rockstar', 
    name: 'Rockstar', 
    prompt: `${IDENTITY_PROMPT} The person is a famous Rockstar performing on a concert stage, holding a microphone, surrounded by stage lights and fog. Cool fashion, energetic vibe.`,
    color: 'bg-purple-500'
  },
  { 
    id: 'scientist', 
    name: 'Scientist', 
    prompt: `${IDENTITY_PROMPT} The person is a brilliant Scientist in a futuristic laboratory, wearing safety goggles and a lab coat, examining a glowing test tube. Sci-fi vibes, high tech.`,
    color: 'bg-green-500'
  },
  { 
    id: 'construction', 
    name: 'Builder', 
    prompt: `${IDENTITY_PROMPT} The person is a Construction Worker wearing a hard hat and high-visibility vest, holding blueprints at a busy construction site. Industrial, daylight.`,
    color: 'bg-orange-500'
  },
  { 
    id: 'racer', 
    name: 'Race Driver', 
    prompt: `${IDENTITY_PROMPT} The person is a Formula 1 Race Car Driver in a colorful racing suit, standing next to a fast race car on the track. Sporty, speed, vibrant.`,
    color: 'bg-yellow-500'
  }
];