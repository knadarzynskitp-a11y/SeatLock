export class AppError extends Error
{
    readonly statusCode: number

    constructor(message: string, statusCode: number)
    {
        super(message)
        this.name = "AppError"
        this.statusCode = statusCode
    }
}


export class ValidationError extends AppError
{
    constructor(message: string)
    {
        super(message, 400)
        this.name = "ValidationError"
    }
}

export class NotFoundError extends AppError{
    constructor(message:string)
    {
        super(message, 404)
        this.name = "NotFoundError"
    }
}

export class NoAccess extends AppError {
    constructor(message: string)
    {
        super(message, 403)
        this.name = "NoAccessError"
    }
}

export class AuthorizationError extends AppError
{
    constructor(message: string){
        super(message, 401)
        this.name = "AuthorizationError"
    }
}

export class ConflictError extends AppError
{
    constructor(message: string)
    {
        super(message, 409)
        this.name = "ConflictError"
    }
}

export class PaymentError extends AppError
{
    constructor(message: string)
    {
        super(message, 402)
        this.name = "PaymentError"
    }
}
