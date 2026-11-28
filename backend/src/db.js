import { PrismaClient } from '@prisma/client'

export const prisma = new PrismaClient()

export const USER_INCLUDE = { skills: { include: { skill: true } } }
