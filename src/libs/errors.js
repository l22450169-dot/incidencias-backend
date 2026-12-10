export class AppError extends Error {
  constructor(status, mensajes) {
    super(mensajes.join(' '));
    this.status = status;
    this.mensajes = mensajes;
  }
}