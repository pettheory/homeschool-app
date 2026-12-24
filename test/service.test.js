// @vitest-environment node
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const src = (p) => fs.readFileSync(path.join(import.meta.dirname, '..', p), 'utf8');
const service = JSON.parse(src('service.json'));

// FamilyOS's home server reads service.json to run Word Lab and to back up the children's records.
// Move the records or the health address without changing it, and backups stop silently.
describe('service.json', () => {
  it('backs up the folder the student records are really in', () => {
    const [, parts] = src('server/index.js').match(/studentRoutes\(path\.join\(process\.cwd\(\), ([^)]+)\)\)/);
    expect(service.backup.folders).toContain(parts.replace(/['\s]/g, '').split(',').join('/'));
  });
  it('starts the real server, on its real port, with a health address that exists', () => {
    expect(fs.existsSync(path.join(import.meta.dirname, '..', service.cwd, service.start[1]))).toBe(true);
    expect(src('server/index.js')).toContain(`process.env.SERVER_PORT || ${service.port}`);
    expect(src('server/index.js')).toContain(`app.get('${service.health}'`);
  });
  it('keeps API keys out of the plain copy', () => {
    expect([...service.backup.folders, ...service.backup.sqlite].join(' ')).not.toMatch(/\.env/);
  });
});
