import { Request } from 'express';

export interface IUser {
	id: string;
	name: string;
	email: string;
	password: string;
	createdAt: string;
}

export interface ITask {
	id: string;
	title: string;
	description: string;
	workflow: string;
	boardId: string;
	authorId: string;
}

export interface IBoard {
	id: string;
	name: string;
	description: string;
	authorId: string;
	createdAt: string;
}

export interface IExtendedRequest extends Request {
	user?: Pick<IUser, 'id'>;
}

export enum WorkflowCode {
	TODO = 'todo',
	PROGRESS = 'progress',
	DONE = 'done',
}
