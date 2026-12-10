import jwt from 'jsonwebtoken';
import { TOKEN_SECRET } from '../config.js';

export function createAccessToken(payload) {
  return new Promise((resolve, reject) => {
    jwt.sign(
      payload,
      TOKEN_SECRET,
      { expiresIn: '8h', algorithm: 'HS256' },
      (err, token) => {
        if (err) return reject(err);
        resolve(token);
      }
    );
  });
}