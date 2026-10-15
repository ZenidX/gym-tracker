// Errores de aplicación: el borde HTTP los traduce a códigos, y así ni el
// dominio ni los casos de uso conocen Next ni el protocolo.

export class ApplicationError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class ValidationError extends ApplicationError {
  constructor(
    message: string,
    readonly issues: { path: string; message: string }[] = [],
  ) {
    super(message, 422);
  }
}

export class NotFoundError extends ApplicationError {
  constructor(message = "No encontrado") {
    super(message, 404);
  }
}

export class ConflictError extends ApplicationError {
  constructor(message: string) {
    super(message, 409);
  }
}

export class ForbiddenError extends ApplicationError {
  constructor(message = "Sin permisos") {
    super(message, 403);
  }
}

export class UnauthorizedError extends ApplicationError {
  constructor(message = "No autenticado") {
    super(message, 401);
  }
}
