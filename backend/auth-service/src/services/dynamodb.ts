import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  UpdateCommand,
  DeleteCommand,
  QueryCommand,
} from '@aws-sdk/lib-dynamodb';
import { User } from '../types/auth';

const client = new DynamoDBClient({ region: process.env.REGION });
const dynamoDb = DynamoDBDocumentClient.from(client);

const USERS_TABLE = process.env.USERS_TABLE || 'entangle-users-dev';

export class UserService {
  async createUser(user: User): Promise<User> {
    // Check if email already exists
    // Note: This has a small race condition window. For production with high traffic,
    // consider implementing distributed locking or using DynamoDB Transactions
    // with a separate email-registry table.
    const existingUser = await this.getUserByEmail(user.email);
    if (existingUser) {
      throw new Error(`User with email ${user.email} already exists`);
    }

    // Use ConditionExpression to prevent overwriting existing userId
    const params = {
      TableName: USERS_TABLE,
      Item: user,
      ConditionExpression: 'attribute_not_exists(userId)',
    };

    try {
      await dynamoDb.send(new PutCommand(params));
      return user;
    } catch (error: any) {
      if (error.name === 'ConditionalCheckFailedException') {
        throw new Error(`User with userId ${user.userId} already exists`);
      }
      throw error;
    }
  }

  async getUserById(userId: string): Promise<User | null> {
    const params = {
      TableName: USERS_TABLE,
      Key: { userId },
    };

    const result = await dynamoDb.send(new GetCommand(params));
    return result.Item as User | null;
  }

  async getUserByEmail(email: string): Promise<User | null> {
    const params = {
      TableName: USERS_TABLE,
      IndexName: 'email-index',
      KeyConditionExpression: 'email = :email',
      ExpressionAttributeValues: {
        ':email': email,
      },
    };

    const result = await dynamoDb.send(new QueryCommand(params));
    return result.Items?.[0] as User | null;
  }

  async updateUser(userId: string, updates: Partial<User>): Promise<User> {
    const updateExpression: string[] = [];
    const expressionAttributeNames: Record<string, string> = {};
    const expressionAttributeValues: Record<string, any> = {};

    Object.entries(updates).forEach(([key, value]) => {
      if (value !== undefined) {
        updateExpression.push(`#${key} = :${key}`);
        expressionAttributeNames[`#${key}`] = key;
        expressionAttributeValues[`:${key}`] = value;
      }
    });

    const params = {
      TableName: USERS_TABLE,
      Key: { userId },
      UpdateExpression: `SET ${updateExpression.join(', ')}, updatedAt = :updatedAt`,
      ExpressionAttributeNames: expressionAttributeNames,
      ExpressionAttributeValues: {
        ...expressionAttributeValues,
        ':updatedAt': new Date().toISOString(),
      },
      ReturnValues: 'ALL_NEW' as const,
    };

    const result = await dynamoDb.send(new UpdateCommand(params));
    return result.Attributes as User;
  }

  async updateLastLogin(userId: string): Promise<void> {
    await this.updateUser(userId, {
      lastLogin: new Date().toISOString(),
    });
  }

  async deleteUser(userId: string): Promise<void> {
    const params = {
      TableName: USERS_TABLE,
      Key: { userId },
    };

    await dynamoDb.send(new DeleteCommand(params));
  }
}