export const campoTexto = (etiqueta, femenino = false) => ({
  error: (issue) =>
    issue.input === undefined
      ? `${etiqueta} es obligatori${femenino ? 'a' : 'o'}`
      : `${etiqueta} debe ser texto`,
});