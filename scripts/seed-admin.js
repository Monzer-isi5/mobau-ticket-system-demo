// scripts/seed-admin.js
const { scrypt, randomBytes } = require('crypto');
const { promisify } = require('util');
const fs = require('fs');
const path = require('path');

const scryptAsync = promisify(scrypt);

async function main() {
  const salt = randomBytes(16).toString('hex');
  const derivedKey = await scryptAsync('admin123', salt, 64);
  const hash = derivedKey.toString('hex');
  const data = { admins: [{ username: 'admin', hash, salt }] };
  const filePath = path.join(__dirname, '..', 'data', 'admins.json');
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
  console.log('Created data/admins.json');
  console.log('Username: admin | Password: admin123');
  console.log('Change these credentials before deploying to production.');
}

main().catch((err) => { console.error(err); process.exit(1); });
