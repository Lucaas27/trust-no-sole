import expo from 'eslint-config-expo/flat.js';
import { defineConfig } from 'eslint/config';

export default defineConfig([expo, { ignores: ['.expo/*', 'dist/*', 'ios/*', 'android/*'] }]);
