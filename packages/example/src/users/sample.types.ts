/** Types generated for queries found in "src/users/sample.ts" */

/** 'GetUsersWithComments' parameters type */
export interface IGetUsersWithCommentsParams {
  minCommentCount: number;
}

/** 'GetUsersWithComments' return type */
export interface IGetUsersWithCommentsResult {
  /** Age (in years) */
  age: number | null;
  email: string;
  first_name: string | null;
  id: number;
  last_name: string | null;
  registration_date: string;
  user_name: string;
}

/** 'GetUsersWithComments' query type */
export interface IGetUsersWithCommentsQuery {
  params: IGetUsersWithCommentsParams;
  result: IGetUsersWithCommentsResult;
}

/** 'GetUsersExcept' parameters type */
export interface IGetUsersExceptParams {
  excludedUserId?: number | null | void;
}

/** 'GetUsersExcept' return type */
export interface IGetUsersExceptResult {
  id: number;
  user_name: string;
}

/** 'GetUsersExcept' query type */
export interface IGetUsersExceptQuery {
  params: IGetUsersExceptParams;
  result: IGetUsersExceptResult;
}

/** 'SelectExistsQuery' parameters type */
export type ISelectExistsQueryParams = void;

/** 'SelectExistsQuery' return type */
export interface ISelectExistsQueryResult {
  isTransactionExists: boolean | null;
}

/** 'SelectExistsQuery' query type */
export interface ISelectExistsQueryQuery {
  params: ISelectExistsQueryParams;
  result: ISelectExistsQueryResult;
}

