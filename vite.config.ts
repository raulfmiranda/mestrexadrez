import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// No GitHub Pages o site fica em https://<usuario>.github.io/<repositorio>/.
// O workflow define BASE_PATH=/<repositorio>/; localmente o padrão é /mestrexadrez/.
export default defineConfig({
  base: process.env.BASE_PATH ?? '/mestrexadrez/',
  plugins: [react()],
});
