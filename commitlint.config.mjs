// Mensajes de commit con Conventional Commits (en español).
// Ejemplo: feat(clientes): agrega búsqueda por cédula
const config = {
  extends: ["@commitlint/config-conventional"],
  rules: {
    "body-max-line-length": [2, "always", 120],
  },
};

export default config;
