import express, { Response } from 'express';
import { Db, MongoClient } from 'mongodb';

import { Password } from './modules';
import { IExtendedRequest, WorkflowCode } from './interfaces';

const { URI, PORT } = process.env!;
if (!URI || !PORT) {
	console.error('URI is not defined');
	throw new Error('URI is not defined');
}

const app = express();
app.use(express.json());

let client: MongoClient;
let db: Db;

async function connect() {
	try {
		client = new MongoClient(URI!);

		await client.connect();
		console.log('Успішно підключено до MongoDB Atlas');

		return client;
	} catch (error: any) {
		console.log(`An error occured: ${error.message}`);
	}
}

connect()
	.then((client) => {
		if (client) db = client.db('task-manager');
		app.listen(PORT, () => {
			console.log(
				`Server running at http://localhost:${PORT}/`,
			);
		});
	})
	.catch((error) => {
		console.error(
			`An error occured while stating server: ${error.message}`,
		);
	});

app.get('/', (req: IExtendedRequest, res: Response) => {
	res.json({ message: 'This is a home page!' });
});

app.route('/collections').get(async (req: IExtendedRequest, res: Response) => {
	const collections = await db!.listCollections().toArray();
	const collectionName = collections.map((col: any) => col.name);
	res.json(collectionName);
});

app.route('/users')
	.get(async (req: IExtendedRequest, res: Response) => {
		const foundUsers = await db!
			.collection('users')
			.find()
			.toArray();
		res.json(foundUsers);
	})
	.post(async (req: IExtendedRequest, res: Response) => {
		const { name, email, password } = req.body;
		const hashedPassword = await Password.hash(password);

		await db!.collection('users').insertOne({
			id: crypto.randomUUID(),
			name,
			email,
			password: hashedPassword,
			createdAt: new Date().toISOString(),
		});
		res.status(200).json({ message: 'User created!' });
	});

app.route('/users/:userId')
	.get(async (req: IExtendedRequest, res: Response) => {
		const { userId } = req.params as { userId: string };

		const user = await db!
			.collection('users')
			.findOne({ id: userId });
		if (!user)
			return res.status(404).json({
				message: `User with ID ${userId} doesn't exist!`,
			});
		res.json(user);
	})
	.delete(async (req: IExtendedRequest, res: Response) => {
		const { userId } = req.params as { userId: string };

		const user = await db!
			.collection('users')
			.findOne({ id: userId });
		if (!user)
			return res.status(404).json({
				message: `User with ID ${userId} doesn't exist!`,
			});
		await db!.collection('users').deleteOne({ id: userId });
		res.status(200).json({ message: 'User deleted!' });
	});

app.route('/boards')
	.get(async (req: IExtendedRequest, res: Response) => {
		const foundBoards = await db!
			.collection('boards')
			.find()
			.toArray();
		res.json(foundBoards);
	})
	.post(async (req: IExtendedRequest, res: Response) => {
		const { name, description } = req.body;
		const { authorId } = req.query as { authorId: string };
		await db!.collection('boards').insertOne({
			id: crypto.randomUUID(),
			name,
			description,
			authorId: authorId,
			createdAt: new Date().toISOString(),
		});
		res.status(200).json({ message: 'Board created!' });
	});

app.route('/boards/:boardId')
	.get(async (req: IExtendedRequest, res: Response) => {
		const { boardId } = req.params as { boardId: string };
		const board = await db!
			.collection('boards')
			.findOne({ id: boardId });
		if (!board)
			return res.status(404).json({
				message: `Board with ID ${boardId} doesn't exist!`,
			});

		res.json(board);
	})
	.patch(async (req: IExtendedRequest, res: Response) => {
		const { boardId } = req.params as { boardId: string };
		const data = req.body;
		const board = await db!
			.collection('boards')
			.findOne({ id: boardId });
		if (!board)
			return res.status(404).json({
				message: `Board with ID ${boardId} doesn't exist!`,
			});
		await db!
			.collection('boards')
			.updateOne({ id: boardId }, { $set: data });
		res.status(200).json({ message: `Task ${boardId} updated!` });
	})
	.delete(async (req: IExtendedRequest, res: Response) => {
		const { boardId } = req.params as { boardId: string };

		const board = await db!
			.collection('boards')
			.findOne({ id: boardId });
		if (!board)
			return res.status(404).json({
				message: `Board with ID ${boardId} doesn't exist!`,
			});
		await db!.collection('boards').deleteOne({ id: boardId });
		res.status(200).json({ message: 'Board deleted!' });
	});

app.route('/tasks')
	.get(async (req: IExtendedRequest, res: Response) => {
		const foundTasks = await db!
			.collection('tasks')
			.find()
			.toArray();
		res.json(foundTasks);
	})
	.post(async (req: IExtendedRequest, res: Response) => {
		const { title, description } = req.body;
		const { authorId, boardId } = req.query as {
			authorId: string;
			boardId: string;
		};
		await db!.collection('tasks').insertOne({
			id: crypto.randomUUID(),
			title,
			description,
			workflow: WorkflowCode.TODO,
			boardId,
			authorId,
		});
		res.status(200).json({ message: 'Task created!' });
	});

app.route('/tasks/:taskId')
	.get(async (req: IExtendedRequest, res: Response) => {
		const { taskId } = req.params as { taskId: string };
		const task = await db!
			.collection('tasks')
			.findOne({ id: taskId });
		if (!task)
			return res.status(404).json({
				message: `Task with ID ${taskId} doesn't exist!`,
			});

		res.json(task);
	})
	.patch(async (req: IExtendedRequest, res: Response) => {
		const { taskId } = req.params as { taskId: string };
		const data = req.body;
		const task = await db!
			.collection('tasks')
			.findOne({ id: taskId });
		if (!task)
			return res.status(404).json({
				message: `Task with ID ${taskId} doesn't exist!`,
			});
		await db!
			.collection('tasks')
			.updateOne({ id: taskId }, { $set: data });
		res.status(200).json({ message: `Task ${taskId} updated!` });
	})
	.delete(async (req: IExtendedRequest, res: Response) => {
		const { taskId } = req.params as { taskId: string };

		const task = await db!
			.collection('tasks')
			.findOne({ id: taskId });
		if (!task)
			return res.status(404).json({
				message: `Task with ID ${taskId} doesn't exist!`,
			});
		await db!.collection('tasks').deleteOne({ id: taskId });
		res.status(200).json({ message: 'Task deleted!' });
	});
