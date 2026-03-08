// ─────────────────────────────────────────────────────────
// services/api.js  —  Shama BirdNET Backend Integration
// ─────────────────────────────────────────────────────────
// Run backend first:
//   python backend_server.py
//
// For local testing:
//   - Android emulator: http://10.0.2.2:5000
//   - iOS simulator:    http://localhost:5000
//   - Physical device:  http://<YOUR_PC_IP>:5000
// ─────────────────────────────────────────────────────────

import { Platform } from 'react-native';

const LOCAL_IP = '10.125.146.209';  // <-- CHANGE THIS to your PC's IP (run ipconfig)

const BASE_URL = Platform.OS === 'android'
  ? 'http://10.0.2.2:5000'
  : `http://${LOCAL_IP}:5000`;

const TIMEOUT_MS = 30000;

// ─────────────────────────────────────────────────────────

class APIError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function fetchWithTimeout(url, options, timeout = TIMEOUT_MS) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    clearTimeout(id);
    return response;
  } catch (err) {
    clearTimeout(id);
    if (err.name === 'AbortError') throw new APIError('Request timed out after 30s', 408);
    throw new APIError('Cannot connect to server. Is backend_server.py running?', 0);
  }
}

// ─────────────────────────────────────────────────────────
// HEALTH CHECK — GET /health
// ─────────────────────────────────────────────────────────

export async function checkBackendHealth() {
  try {
    const response = await fetchWithTimeout(
      `${BASE_URL}/health`,
      { method: 'GET' },
      5000
    );
    return response.ok;
  } catch {
    return false;
  }
}

// ─────────────────────────────────────────────────────────
// CLASSIFY AUDIO — POST /predict
// ─────────────────────────────────────────────────────────
//
// Response shape from backend_server.py:
// {
//   "species":     "Asian Koel",
//   "latin":       "Eudynamys scolopaceus",
//   "confidence":  96.4,
//   "family":      "Cuculidae",
//   "habitat":     "Urban / Gardens",
//   "rarity":      "Common",
//   "predictions": [
//     { "name": "Asian Koel",       "latin": "Eudynamys scolopaceus", "confidence": 96.4 },
//     { "name": "House Crow",       "latin": "Corvus splendens",       "confidence": 2.1  },
//   ],
//   "error": null
// }
// ─────────────────────────────────────────────────────────

export async function classifyAudio(audioUri, mimeType = 'audio/mp4') {
  const formData = new FormData();
  formData.append('audio', {        // field name must be 'audio' — matches backend_server.py
    uri:  audioUri,
    type: mimeType,
    name: 'recording.' + (mimeType.split('/')[1] || 'mp4'),
  });

  const response = await fetchWithTimeout(
  `${BASE_URL}/predict`,
  {
    method: 'POST',
    body: formData,
  }
);

  if (!response.ok) {
    const text = await response.text().catch(() => 'Unknown error');
    throw new APIError(`Server error ${response.status}: ${text}`, response.status);
  }

  const data = await response.json();
  if (data.error) throw new APIError(data.error, 500);
  return data;
}

export { BASE_URL };
