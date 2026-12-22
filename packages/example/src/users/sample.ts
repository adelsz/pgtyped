import { sql } from '@pgtyped/runtime';
import {
  IGetUsersExceptQuery,
  IGetUsersWithCommentsQuery,
} from './sample.types.js';
import { Client } from 'pg';

export async function getUsersWithComment(
  minCommentCount: number,
  client: Client,
) {
  const getUsersWithComments = sql<IGetUsersWithCommentsQuery>`
    SELECT u.* FROM users u
    INNER JOIN book_comments bc ON u.id = bc.user_id
    GROUP BY u.id
    HAVING count(bc.id) > $minCommentCount!::int`;
  const result = await getUsersWithComments.run({ minCommentCount }, client);
  return result[0];
}

export async function getUsersExcept(excludedUserId: number, client: Client) {
  // The comments and strings below hold an apostrophe, a semicolon and `$name`,
  // and `!=` follows a parameter: none of them is part of a parameter (#648).
  const getUsersExcept = sql<IGetUsersExceptQuery>`
    SELECT u.id, u.user_name
    FROM users u
    -- every user's row; but one
    WHERE $excludedUserId != u.id /* not $hidden */
      AND u.email != 'it''s $notAParam'
    ORDER BY u.id`;
  return getUsersExcept.run({ excludedUserId }, client);
}

const selectExistsQuery = sql`SELECT EXISTS ( SELECT 1 WHERE true ) AS "isTransactionExists";`;
