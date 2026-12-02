
/**
 * Client
**/

import * as runtime from './runtime/library.js';
import $Types = runtime.Types // general types
import $Public = runtime.Types.Public
import $Utils = runtime.Types.Utils
import $Extensions = runtime.Types.Extensions
import $Result = runtime.Types.Result

export type PrismaPromise<T> = $Public.PrismaPromise<T>


/**
 * Model CourseEnquiry
 * 
 */
export type CourseEnquiry = $Result.DefaultSelection<Prisma.$CourseEnquiryPayload>
/**
 * Model EnquiryFollowUp
 * 
 */
export type EnquiryFollowUp = $Result.DefaultSelection<Prisma.$EnquiryFollowUpPayload>

/**
 * ##  Prisma Client ʲˢ
 * 
 * Type-safe database client for TypeScript & Node.js
 * @example
 * ```
 * const prisma = new PrismaClient()
 * // Fetch zero or more CourseEnquiries
 * const courseEnquiries = await prisma.courseEnquiry.findMany()
 * ```
 *
 * 
 * Read more in our [docs](https://www.prisma.io/docs/reference/tools-and-interfaces/prisma-client).
 */
export class PrismaClient<
  ClientOptions extends Prisma.PrismaClientOptions = Prisma.PrismaClientOptions,
  U = 'log' extends keyof ClientOptions ? ClientOptions['log'] extends Array<Prisma.LogLevel | Prisma.LogDefinition> ? Prisma.GetEvents<ClientOptions['log']> : never : never,
  ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs
> {
  [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['other'] }

    /**
   * ##  Prisma Client ʲˢ
   * 
   * Type-safe database client for TypeScript & Node.js
   * @example
   * ```
   * const prisma = new PrismaClient()
   * // Fetch zero or more CourseEnquiries
   * const courseEnquiries = await prisma.courseEnquiry.findMany()
   * ```
   *
   * 
   * Read more in our [docs](https://www.prisma.io/docs/reference/tools-and-interfaces/prisma-client).
   */

  constructor(optionsArg ?: Prisma.Subset<ClientOptions, Prisma.PrismaClientOptions>);
  $on<V extends U>(eventType: V, callback: (event: V extends 'query' ? Prisma.QueryEvent : Prisma.LogEvent) => void): void;

  /**
   * Connect with the database
   */
  $connect(): $Utils.JsPromise<void>;

  /**
   * Disconnect from the database
   */
  $disconnect(): $Utils.JsPromise<void>;

  /**
   * Add a middleware
   * @deprecated since 4.16.0. For new code, prefer client extensions instead.
   * @see https://pris.ly/d/extensions
   */
  $use(cb: Prisma.Middleware): void

/**
   * Executes a prepared raw query and returns the number of affected rows.
   * @example
   * ```
   * const result = await prisma.$executeRaw`UPDATE User SET cool = ${true} WHERE email = ${'user@email.com'};`
   * ```
   * 
   * Read more in our [docs](https://www.prisma.io/docs/reference/tools-and-interfaces/prisma-client/raw-database-access).
   */
  $executeRaw<T = unknown>(query: TemplateStringsArray | Prisma.Sql, ...values: any[]): Prisma.PrismaPromise<number>;

  /**
   * Executes a raw query and returns the number of affected rows.
   * Susceptible to SQL injections, see documentation.
   * @example
   * ```
   * const result = await prisma.$executeRawUnsafe('UPDATE User SET cool = $1 WHERE email = $2 ;', true, 'user@email.com')
   * ```
   * 
   * Read more in our [docs](https://www.prisma.io/docs/reference/tools-and-interfaces/prisma-client/raw-database-access).
   */
  $executeRawUnsafe<T = unknown>(query: string, ...values: any[]): Prisma.PrismaPromise<number>;

  /**
   * Performs a prepared raw query and returns the `SELECT` data.
   * @example
   * ```
   * const result = await prisma.$queryRaw`SELECT * FROM User WHERE id = ${1} OR email = ${'user@email.com'};`
   * ```
   * 
   * Read more in our [docs](https://www.prisma.io/docs/reference/tools-and-interfaces/prisma-client/raw-database-access).
   */
  $queryRaw<T = unknown>(query: TemplateStringsArray | Prisma.Sql, ...values: any[]): Prisma.PrismaPromise<T>;

  /**
   * Performs a raw query and returns the `SELECT` data.
   * Susceptible to SQL injections, see documentation.
   * @example
   * ```
   * const result = await prisma.$queryRawUnsafe('SELECT * FROM User WHERE id = $1 OR email = $2;', 1, 'user@email.com')
   * ```
   * 
   * Read more in our [docs](https://www.prisma.io/docs/reference/tools-and-interfaces/prisma-client/raw-database-access).
   */
  $queryRawUnsafe<T = unknown>(query: string, ...values: any[]): Prisma.PrismaPromise<T>;


  /**
   * Allows the running of a sequence of read/write operations that are guaranteed to either succeed or fail as a whole.
   * @example
   * ```
   * const [george, bob, alice] = await prisma.$transaction([
   *   prisma.user.create({ data: { name: 'George' } }),
   *   prisma.user.create({ data: { name: 'Bob' } }),
   *   prisma.user.create({ data: { name: 'Alice' } }),
   * ])
   * ```
   * 
   * Read more in our [docs](https://www.prisma.io/docs/concepts/components/prisma-client/transactions).
   */
  $transaction<P extends Prisma.PrismaPromise<any>[]>(arg: [...P], options?: { isolationLevel?: Prisma.TransactionIsolationLevel }): $Utils.JsPromise<runtime.Types.Utils.UnwrapTuple<P>>

  $transaction<R>(fn: (prisma: Omit<PrismaClient, runtime.ITXClientDenyList>) => $Utils.JsPromise<R>, options?: { maxWait?: number, timeout?: number, isolationLevel?: Prisma.TransactionIsolationLevel }): $Utils.JsPromise<R>


  $extends: $Extensions.ExtendsHook<"extends", Prisma.TypeMapCb, ExtArgs>

      /**
   * `prisma.courseEnquiry`: Exposes CRUD operations for the **CourseEnquiry** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more CourseEnquiries
    * const courseEnquiries = await prisma.courseEnquiry.findMany()
    * ```
    */
  get courseEnquiry(): Prisma.CourseEnquiryDelegate<ExtArgs>;

  /**
   * `prisma.enquiryFollowUp`: Exposes CRUD operations for the **EnquiryFollowUp** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more EnquiryFollowUps
    * const enquiryFollowUps = await prisma.enquiryFollowUp.findMany()
    * ```
    */
  get enquiryFollowUp(): Prisma.EnquiryFollowUpDelegate<ExtArgs>;
}

export namespace Prisma {
  export import DMMF = runtime.DMMF

  export type PrismaPromise<T> = $Public.PrismaPromise<T>

  /**
   * Validator
   */
  export import validator = runtime.Public.validator

  /**
   * Prisma Errors
   */
  export import PrismaClientKnownRequestError = runtime.PrismaClientKnownRequestError
  export import PrismaClientUnknownRequestError = runtime.PrismaClientUnknownRequestError
  export import PrismaClientRustPanicError = runtime.PrismaClientRustPanicError
  export import PrismaClientInitializationError = runtime.PrismaClientInitializationError
  export import PrismaClientValidationError = runtime.PrismaClientValidationError
  export import NotFoundError = runtime.NotFoundError

  /**
   * Re-export of sql-template-tag
   */
  export import sql = runtime.sqltag
  export import empty = runtime.empty
  export import join = runtime.join
  export import raw = runtime.raw
  export import Sql = runtime.Sql



  /**
   * Decimal.js
   */
  export import Decimal = runtime.Decimal

  export type DecimalJsLike = runtime.DecimalJsLike

  /**
   * Metrics 
   */
  export type Metrics = runtime.Metrics
  export type Metric<T> = runtime.Metric<T>
  export type MetricHistogram = runtime.MetricHistogram
  export type MetricHistogramBucket = runtime.MetricHistogramBucket

  /**
  * Extensions
  */
  export import Extension = $Extensions.UserArgs
  export import getExtensionContext = runtime.Extensions.getExtensionContext
  export import Args = $Public.Args
  export import Payload = $Public.Payload
  export import Result = $Public.Result
  export import Exact = $Public.Exact

  /**
   * Prisma Client JS version: 5.22.0
   * Query Engine version: 605197351a3c8bdd595af2d2a9bc3025bca48ea2
   */
  export type PrismaVersion = {
    client: string
  }

  export const prismaVersion: PrismaVersion 

  /**
   * Utility Types
   */


  export import JsonObject = runtime.JsonObject
  export import JsonArray = runtime.JsonArray
  export import JsonValue = runtime.JsonValue
  export import InputJsonObject = runtime.InputJsonObject
  export import InputJsonArray = runtime.InputJsonArray
  export import InputJsonValue = runtime.InputJsonValue

  /**
   * Types of the values used to represent different kinds of `null` values when working with JSON fields.
   * 
   * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
   */
  namespace NullTypes {
    /**
    * Type of `Prisma.DbNull`.
    * 
    * You cannot use other instances of this class. Please use the `Prisma.DbNull` value.
    * 
    * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
    */
    class DbNull {
      private DbNull: never
      private constructor()
    }

    /**
    * Type of `Prisma.JsonNull`.
    * 
    * You cannot use other instances of this class. Please use the `Prisma.JsonNull` value.
    * 
    * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
    */
    class JsonNull {
      private JsonNull: never
      private constructor()
    }

    /**
    * Type of `Prisma.AnyNull`.
    * 
    * You cannot use other instances of this class. Please use the `Prisma.AnyNull` value.
    * 
    * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
    */
    class AnyNull {
      private AnyNull: never
      private constructor()
    }
  }

  /**
   * Helper for filtering JSON entries that have `null` on the database (empty on the db)
   * 
   * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
   */
  export const DbNull: NullTypes.DbNull

  /**
   * Helper for filtering JSON entries that have JSON `null` values (not empty on the db)
   * 
   * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
   */
  export const JsonNull: NullTypes.JsonNull

  /**
   * Helper for filtering JSON entries that are `Prisma.DbNull` or `Prisma.JsonNull`
   * 
   * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
   */
  export const AnyNull: NullTypes.AnyNull

  type SelectAndInclude = {
    select: any
    include: any
  }

  type SelectAndOmit = {
    select: any
    omit: any
  }

  /**
   * Get the type of the value, that the Promise holds.
   */
  export type PromiseType<T extends PromiseLike<any>> = T extends PromiseLike<infer U> ? U : T;

  /**
   * Get the return type of a function which returns a Promise.
   */
  export type PromiseReturnType<T extends (...args: any) => $Utils.JsPromise<any>> = PromiseType<ReturnType<T>>

  /**
   * From T, pick a set of properties whose keys are in the union K
   */
  type Prisma__Pick<T, K extends keyof T> = {
      [P in K]: T[P];
  };


  export type Enumerable<T> = T | Array<T>;

  export type RequiredKeys<T> = {
    [K in keyof T]-?: {} extends Prisma__Pick<T, K> ? never : K
  }[keyof T]

  export type TruthyKeys<T> = keyof {
    [K in keyof T as T[K] extends false | undefined | null ? never : K]: K
  }

  export type TrueKeys<T> = TruthyKeys<Prisma__Pick<T, RequiredKeys<T>>>

  /**
   * Subset
   * @desc From `T` pick properties that exist in `U`. Simple version of Intersection
   */
  export type Subset<T, U> = {
    [key in keyof T]: key extends keyof U ? T[key] : never;
  };

  /**
   * SelectSubset
   * @desc From `T` pick properties that exist in `U`. Simple version of Intersection.
   * Additionally, it validates, if both select and include are present. If the case, it errors.
   */
  export type SelectSubset<T, U> = {
    [key in keyof T]: key extends keyof U ? T[key] : never
  } &
    (T extends SelectAndInclude
      ? 'Please either choose `select` or `include`.'
      : T extends SelectAndOmit
        ? 'Please either choose `select` or `omit`.'
        : {})

  /**
   * Subset + Intersection
   * @desc From `T` pick properties that exist in `U` and intersect `K`
   */
  export type SubsetIntersection<T, U, K> = {
    [key in keyof T]: key extends keyof U ? T[key] : never
  } &
    K

  type Without<T, U> = { [P in Exclude<keyof T, keyof U>]?: never };

  /**
   * XOR is needed to have a real mutually exclusive union type
   * https://stackoverflow.com/questions/42123407/does-typescript-support-mutually-exclusive-types
   */
  type XOR<T, U> =
    T extends object ?
    U extends object ?
      (Without<T, U> & U) | (Without<U, T> & T)
    : U : T


  /**
   * Is T a Record?
   */
  type IsObject<T extends any> = T extends Array<any>
  ? False
  : T extends Date
  ? False
  : T extends Uint8Array
  ? False
  : T extends BigInt
  ? False
  : T extends object
  ? True
  : False


  /**
   * If it's T[], return T
   */
  export type UnEnumerate<T extends unknown> = T extends Array<infer U> ? U : T

  /**
   * From ts-toolbelt
   */

  type __Either<O extends object, K extends Key> = Omit<O, K> &
    {
      // Merge all but K
      [P in K]: Prisma__Pick<O, P & keyof O> // With K possibilities
    }[K]

  type EitherStrict<O extends object, K extends Key> = Strict<__Either<O, K>>

  type EitherLoose<O extends object, K extends Key> = ComputeRaw<__Either<O, K>>

  type _Either<
    O extends object,
    K extends Key,
    strict extends Boolean
  > = {
    1: EitherStrict<O, K>
    0: EitherLoose<O, K>
  }[strict]

  type Either<
    O extends object,
    K extends Key,
    strict extends Boolean = 1
  > = O extends unknown ? _Either<O, K, strict> : never

  export type Union = any

  type PatchUndefined<O extends object, O1 extends object> = {
    [K in keyof O]: O[K] extends undefined ? At<O1, K> : O[K]
  } & {}

  /** Helper Types for "Merge" **/
  export type IntersectOf<U extends Union> = (
    U extends unknown ? (k: U) => void : never
  ) extends (k: infer I) => void
    ? I
    : never

  export type Overwrite<O extends object, O1 extends object> = {
      [K in keyof O]: K extends keyof O1 ? O1[K] : O[K];
  } & {};

  type _Merge<U extends object> = IntersectOf<Overwrite<U, {
      [K in keyof U]-?: At<U, K>;
  }>>;

  type Key = string | number | symbol;
  type AtBasic<O extends object, K extends Key> = K extends keyof O ? O[K] : never;
  type AtStrict<O extends object, K extends Key> = O[K & keyof O];
  type AtLoose<O extends object, K extends Key> = O extends unknown ? AtStrict<O, K> : never;
  export type At<O extends object, K extends Key, strict extends Boolean = 1> = {
      1: AtStrict<O, K>;
      0: AtLoose<O, K>;
  }[strict];

  export type ComputeRaw<A extends any> = A extends Function ? A : {
    [K in keyof A]: A[K];
  } & {};

  export type OptionalFlat<O> = {
    [K in keyof O]?: O[K];
  } & {};

  type _Record<K extends keyof any, T> = {
    [P in K]: T;
  };

  // cause typescript not to expand types and preserve names
  type NoExpand<T> = T extends unknown ? T : never;

  // this type assumes the passed object is entirely optional
  type AtLeast<O extends object, K extends string> = NoExpand<
    O extends unknown
    ? | (K extends keyof O ? { [P in K]: O[P] } & O : O)
      | {[P in keyof O as P extends K ? K : never]-?: O[P]} & O
    : never>;

  type _Strict<U, _U = U> = U extends unknown ? U & OptionalFlat<_Record<Exclude<Keys<_U>, keyof U>, never>> : never;

  export type Strict<U extends object> = ComputeRaw<_Strict<U>>;
  /** End Helper Types for "Merge" **/

  export type Merge<U extends object> = ComputeRaw<_Merge<Strict<U>>>;

  /**
  A [[Boolean]]
  */
  export type Boolean = True | False

  // /**
  // 1
  // */
  export type True = 1

  /**
  0
  */
  export type False = 0

  export type Not<B extends Boolean> = {
    0: 1
    1: 0
  }[B]

  export type Extends<A1 extends any, A2 extends any> = [A1] extends [never]
    ? 0 // anything `never` is false
    : A1 extends A2
    ? 1
    : 0

  export type Has<U extends Union, U1 extends Union> = Not<
    Extends<Exclude<U1, U>, U1>
  >

  export type Or<B1 extends Boolean, B2 extends Boolean> = {
    0: {
      0: 0
      1: 1
    }
    1: {
      0: 1
      1: 1
    }
  }[B1][B2]

  export type Keys<U extends Union> = U extends unknown ? keyof U : never

  type Cast<A, B> = A extends B ? A : B;

  export const type: unique symbol;



  /**
   * Used by group by
   */

  export type GetScalarType<T, O> = O extends object ? {
    [P in keyof T]: P extends keyof O
      ? O[P]
      : never
  } : never

  type FieldPaths<
    T,
    U = Omit<T, '_avg' | '_sum' | '_count' | '_min' | '_max'>
  > = IsObject<T> extends True ? U : T

  type GetHavingFields<T> = {
    [K in keyof T]: Or<
      Or<Extends<'OR', K>, Extends<'AND', K>>,
      Extends<'NOT', K>
    > extends True
      ? // infer is only needed to not hit TS limit
        // based on the brilliant idea of Pierre-Antoine Mills
        // https://github.com/microsoft/TypeScript/issues/30188#issuecomment-478938437
        T[K] extends infer TK
        ? GetHavingFields<UnEnumerate<TK> extends object ? Merge<UnEnumerate<TK>> : never>
        : never
      : {} extends FieldPaths<T[K]>
      ? never
      : K
  }[keyof T]

  /**
   * Convert tuple to union
   */
  type _TupleToUnion<T> = T extends (infer E)[] ? E : never
  type TupleToUnion<K extends readonly any[]> = _TupleToUnion<K>
  type MaybeTupleToUnion<T> = T extends any[] ? TupleToUnion<T> : T

  /**
   * Like `Pick`, but additionally can also accept an array of keys
   */
  type PickEnumerable<T, K extends Enumerable<keyof T> | keyof T> = Prisma__Pick<T, MaybeTupleToUnion<K>>

  /**
   * Exclude all keys with underscores
   */
  type ExcludeUnderscoreKeys<T extends string> = T extends `_${string}` ? never : T


  export type FieldRef<Model, FieldType> = runtime.FieldRef<Model, FieldType>

  type FieldRefInputType<Model, FieldType> = Model extends never ? never : FieldRef<Model, FieldType>


  export const ModelName: {
    CourseEnquiry: 'CourseEnquiry',
    EnquiryFollowUp: 'EnquiryFollowUp'
  };

  export type ModelName = (typeof ModelName)[keyof typeof ModelName]


  export type Datasources = {
    db?: Datasource
  }

  interface TypeMapCb extends $Utils.Fn<{extArgs: $Extensions.InternalArgs, clientOptions: PrismaClientOptions }, $Utils.Record<string, any>> {
    returns: Prisma.TypeMap<this['params']['extArgs'], this['params']['clientOptions']>
  }

  export type TypeMap<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, ClientOptions = {}> = {
    meta: {
      modelProps: "courseEnquiry" | "enquiryFollowUp"
      txIsolationLevel: Prisma.TransactionIsolationLevel
    }
    model: {
      CourseEnquiry: {
        payload: Prisma.$CourseEnquiryPayload<ExtArgs>
        fields: Prisma.CourseEnquiryFieldRefs
        operations: {
          findUnique: {
            args: Prisma.CourseEnquiryFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CourseEnquiryPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.CourseEnquiryFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CourseEnquiryPayload>
          }
          findFirst: {
            args: Prisma.CourseEnquiryFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CourseEnquiryPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.CourseEnquiryFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CourseEnquiryPayload>
          }
          findMany: {
            args: Prisma.CourseEnquiryFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CourseEnquiryPayload>[]
          }
          create: {
            args: Prisma.CourseEnquiryCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CourseEnquiryPayload>
          }
          createMany: {
            args: Prisma.CourseEnquiryCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.CourseEnquiryCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CourseEnquiryPayload>[]
          }
          delete: {
            args: Prisma.CourseEnquiryDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CourseEnquiryPayload>
          }
          update: {
            args: Prisma.CourseEnquiryUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CourseEnquiryPayload>
          }
          deleteMany: {
            args: Prisma.CourseEnquiryDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.CourseEnquiryUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          upsert: {
            args: Prisma.CourseEnquiryUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CourseEnquiryPayload>
          }
          aggregate: {
            args: Prisma.CourseEnquiryAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateCourseEnquiry>
          }
          groupBy: {
            args: Prisma.CourseEnquiryGroupByArgs<ExtArgs>
            result: $Utils.Optional<CourseEnquiryGroupByOutputType>[]
          }
          count: {
            args: Prisma.CourseEnquiryCountArgs<ExtArgs>
            result: $Utils.Optional<CourseEnquiryCountAggregateOutputType> | number
          }
        }
      }
      EnquiryFollowUp: {
        payload: Prisma.$EnquiryFollowUpPayload<ExtArgs>
        fields: Prisma.EnquiryFollowUpFieldRefs
        operations: {
          findUnique: {
            args: Prisma.EnquiryFollowUpFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EnquiryFollowUpPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.EnquiryFollowUpFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EnquiryFollowUpPayload>
          }
          findFirst: {
            args: Prisma.EnquiryFollowUpFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EnquiryFollowUpPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.EnquiryFollowUpFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EnquiryFollowUpPayload>
          }
          findMany: {
            args: Prisma.EnquiryFollowUpFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EnquiryFollowUpPayload>[]
          }
          create: {
            args: Prisma.EnquiryFollowUpCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EnquiryFollowUpPayload>
          }
          createMany: {
            args: Prisma.EnquiryFollowUpCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.EnquiryFollowUpCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EnquiryFollowUpPayload>[]
          }
          delete: {
            args: Prisma.EnquiryFollowUpDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EnquiryFollowUpPayload>
          }
          update: {
            args: Prisma.EnquiryFollowUpUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EnquiryFollowUpPayload>
          }
          deleteMany: {
            args: Prisma.EnquiryFollowUpDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.EnquiryFollowUpUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          upsert: {
            args: Prisma.EnquiryFollowUpUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EnquiryFollowUpPayload>
          }
          aggregate: {
            args: Prisma.EnquiryFollowUpAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateEnquiryFollowUp>
          }
          groupBy: {
            args: Prisma.EnquiryFollowUpGroupByArgs<ExtArgs>
            result: $Utils.Optional<EnquiryFollowUpGroupByOutputType>[]
          }
          count: {
            args: Prisma.EnquiryFollowUpCountArgs<ExtArgs>
            result: $Utils.Optional<EnquiryFollowUpCountAggregateOutputType> | number
          }
        }
      }
    }
  } & {
    other: {
      payload: any
      operations: {
        $executeRaw: {
          args: [query: TemplateStringsArray | Prisma.Sql, ...values: any[]],
          result: any
        }
        $executeRawUnsafe: {
          args: [query: string, ...values: any[]],
          result: any
        }
        $queryRaw: {
          args: [query: TemplateStringsArray | Prisma.Sql, ...values: any[]],
          result: any
        }
        $queryRawUnsafe: {
          args: [query: string, ...values: any[]],
          result: any
        }
      }
    }
  }
  export const defineExtension: $Extensions.ExtendsHook<"define", Prisma.TypeMapCb, $Extensions.DefaultArgs>
  export type DefaultPrismaClient = PrismaClient
  export type ErrorFormat = 'pretty' | 'colorless' | 'minimal'
  export interface PrismaClientOptions {
    /**
     * Overwrites the datasource url from your schema.prisma file
     */
    datasources?: Datasources
    /**
     * Overwrites the datasource url from your schema.prisma file
     */
    datasourceUrl?: string
    /**
     * @default "colorless"
     */
    errorFormat?: ErrorFormat
    /**
     * @example
     * ```
     * // Defaults to stdout
     * log: ['query', 'info', 'warn', 'error']
     * 
     * // Emit as events
     * log: [
     *   { emit: 'stdout', level: 'query' },
     *   { emit: 'stdout', level: 'info' },
     *   { emit: 'stdout', level: 'warn' }
     *   { emit: 'stdout', level: 'error' }
     * ]
     * ```
     * Read more in our [docs](https://www.prisma.io/docs/reference/tools-and-interfaces/prisma-client/logging#the-log-option).
     */
    log?: (LogLevel | LogDefinition)[]
    /**
     * The default values for transactionOptions
     * maxWait ?= 2000
     * timeout ?= 5000
     */
    transactionOptions?: {
      maxWait?: number
      timeout?: number
      isolationLevel?: Prisma.TransactionIsolationLevel
    }
  }


  /* Types for Logging */
  export type LogLevel = 'info' | 'query' | 'warn' | 'error'
  export type LogDefinition = {
    level: LogLevel
    emit: 'stdout' | 'event'
  }

  export type GetLogType<T extends LogLevel | LogDefinition> = T extends LogDefinition ? T['emit'] extends 'event' ? T['level'] : never : never
  export type GetEvents<T extends any> = T extends Array<LogLevel | LogDefinition> ?
    GetLogType<T[0]> | GetLogType<T[1]> | GetLogType<T[2]> | GetLogType<T[3]>
    : never

  export type QueryEvent = {
    timestamp: Date
    query: string
    params: string
    duration: number
    target: string
  }

  export type LogEvent = {
    timestamp: Date
    message: string
    target: string
  }
  /* End Types for Logging */


  export type PrismaAction =
    | 'findUnique'
    | 'findUniqueOrThrow'
    | 'findMany'
    | 'findFirst'
    | 'findFirstOrThrow'
    | 'create'
    | 'createMany'
    | 'createManyAndReturn'
    | 'update'
    | 'updateMany'
    | 'upsert'
    | 'delete'
    | 'deleteMany'
    | 'executeRaw'
    | 'queryRaw'
    | 'aggregate'
    | 'count'
    | 'runCommandRaw'
    | 'findRaw'
    | 'groupBy'

  /**
   * These options are being passed into the middleware as "params"
   */
  export type MiddlewareParams = {
    model?: ModelName
    action: PrismaAction
    args: any
    dataPath: string[]
    runInTransaction: boolean
  }

  /**
   * The `T` type makes sure, that the `return proceed` is not forgotten in the middleware implementation
   */
  export type Middleware<T = any> = (
    params: MiddlewareParams,
    next: (params: MiddlewareParams) => $Utils.JsPromise<T>,
  ) => $Utils.JsPromise<T>

  // tested in getLogLevel.test.ts
  export function getLogLevel(log: Array<LogLevel | LogDefinition>): LogLevel | undefined;

  /**
   * `PrismaClient` proxy available in interactive transactions.
   */
  export type TransactionClient = Omit<Prisma.DefaultPrismaClient, runtime.ITXClientDenyList>

  export type Datasource = {
    url?: string
  }

  /**
   * Count Types
   */


  /**
   * Count Type CourseEnquiryCountOutputType
   */

  export type CourseEnquiryCountOutputType = {
    followUps: number
  }

  export type CourseEnquiryCountOutputTypeSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    followUps?: boolean | CourseEnquiryCountOutputTypeCountFollowUpsArgs
  }

  // Custom InputTypes
  /**
   * CourseEnquiryCountOutputType without action
   */
  export type CourseEnquiryCountOutputTypeDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CourseEnquiryCountOutputType
     */
    select?: CourseEnquiryCountOutputTypeSelect<ExtArgs> | null
  }

  /**
   * CourseEnquiryCountOutputType without action
   */
  export type CourseEnquiryCountOutputTypeCountFollowUpsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: EnquiryFollowUpWhereInput
  }


  /**
   * Models
   */

  /**
   * Model CourseEnquiry
   */

  export type AggregateCourseEnquiry = {
    _count: CourseEnquiryCountAggregateOutputType | null
    _min: CourseEnquiryMinAggregateOutputType | null
    _max: CourseEnquiryMaxAggregateOutputType | null
  }

  export type CourseEnquiryMinAggregateOutputType = {
    id: string | null
    referenceCode: string | null
    studentName: string | null
    parentName: string | null
    phone: string | null
    email: string | null
    country: string | null
    city: string | null
    classLevel: string | null
    stream: string | null
    board: string | null
    preferredPlan: string | null
    schoolName: string | null
    preferredCallTime: string | null
    status: string | null
    assignedCounsellor: string | null
    notes: string | null
    utmSource: string | null
    utmMedium: string | null
    utmCampaign: string | null
    referrer: string | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type CourseEnquiryMaxAggregateOutputType = {
    id: string | null
    referenceCode: string | null
    studentName: string | null
    parentName: string | null
    phone: string | null
    email: string | null
    country: string | null
    city: string | null
    classLevel: string | null
    stream: string | null
    board: string | null
    preferredPlan: string | null
    schoolName: string | null
    preferredCallTime: string | null
    status: string | null
    assignedCounsellor: string | null
    notes: string | null
    utmSource: string | null
    utmMedium: string | null
    utmCampaign: string | null
    referrer: string | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type CourseEnquiryCountAggregateOutputType = {
    id: number
    referenceCode: number
    studentName: number
    parentName: number
    phone: number
    email: number
    country: number
    city: number
    classLevel: number
    stream: number
    board: number
    preferredPlan: number
    schoolName: number
    preferredCallTime: number
    status: number
    assignedCounsellor: number
    notes: number
    utmSource: number
    utmMedium: number
    utmCampaign: number
    referrer: number
    createdAt: number
    updatedAt: number
    _all: number
  }


  export type CourseEnquiryMinAggregateInputType = {
    id?: true
    referenceCode?: true
    studentName?: true
    parentName?: true
    phone?: true
    email?: true
    country?: true
    city?: true
    classLevel?: true
    stream?: true
    board?: true
    preferredPlan?: true
    schoolName?: true
    preferredCallTime?: true
    status?: true
    assignedCounsellor?: true
    notes?: true
    utmSource?: true
    utmMedium?: true
    utmCampaign?: true
    referrer?: true
    createdAt?: true
    updatedAt?: true
  }

  export type CourseEnquiryMaxAggregateInputType = {
    id?: true
    referenceCode?: true
    studentName?: true
    parentName?: true
    phone?: true
    email?: true
    country?: true
    city?: true
    classLevel?: true
    stream?: true
    board?: true
    preferredPlan?: true
    schoolName?: true
    preferredCallTime?: true
    status?: true
    assignedCounsellor?: true
    notes?: true
    utmSource?: true
    utmMedium?: true
    utmCampaign?: true
    referrer?: true
    createdAt?: true
    updatedAt?: true
  }

  export type CourseEnquiryCountAggregateInputType = {
    id?: true
    referenceCode?: true
    studentName?: true
    parentName?: true
    phone?: true
    email?: true
    country?: true
    city?: true
    classLevel?: true
    stream?: true
    board?: true
    preferredPlan?: true
    schoolName?: true
    preferredCallTime?: true
    status?: true
    assignedCounsellor?: true
    notes?: true
    utmSource?: true
    utmMedium?: true
    utmCampaign?: true
    referrer?: true
    createdAt?: true
    updatedAt?: true
    _all?: true
  }

  export type CourseEnquiryAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which CourseEnquiry to aggregate.
     */
    where?: CourseEnquiryWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of CourseEnquiries to fetch.
     */
    orderBy?: CourseEnquiryOrderByWithRelationInput | CourseEnquiryOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: CourseEnquiryWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` CourseEnquiries from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` CourseEnquiries.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned CourseEnquiries
    **/
    _count?: true | CourseEnquiryCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: CourseEnquiryMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: CourseEnquiryMaxAggregateInputType
  }

  export type GetCourseEnquiryAggregateType<T extends CourseEnquiryAggregateArgs> = {
        [P in keyof T & keyof AggregateCourseEnquiry]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateCourseEnquiry[P]>
      : GetScalarType<T[P], AggregateCourseEnquiry[P]>
  }




  export type CourseEnquiryGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: CourseEnquiryWhereInput
    orderBy?: CourseEnquiryOrderByWithAggregationInput | CourseEnquiryOrderByWithAggregationInput[]
    by: CourseEnquiryScalarFieldEnum[] | CourseEnquiryScalarFieldEnum
    having?: CourseEnquiryScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: CourseEnquiryCountAggregateInputType | true
    _min?: CourseEnquiryMinAggregateInputType
    _max?: CourseEnquiryMaxAggregateInputType
  }

  export type CourseEnquiryGroupByOutputType = {
    id: string
    referenceCode: string
    studentName: string
    parentName: string
    phone: string
    email: string | null
    country: string
    city: string | null
    classLevel: string
    stream: string
    board: string
    preferredPlan: string
    schoolName: string | null
    preferredCallTime: string | null
    status: string
    assignedCounsellor: string | null
    notes: string | null
    utmSource: string | null
    utmMedium: string | null
    utmCampaign: string | null
    referrer: string | null
    createdAt: Date
    updatedAt: Date
    _count: CourseEnquiryCountAggregateOutputType | null
    _min: CourseEnquiryMinAggregateOutputType | null
    _max: CourseEnquiryMaxAggregateOutputType | null
  }

  type GetCourseEnquiryGroupByPayload<T extends CourseEnquiryGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<CourseEnquiryGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof CourseEnquiryGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], CourseEnquiryGroupByOutputType[P]>
            : GetScalarType<T[P], CourseEnquiryGroupByOutputType[P]>
        }
      >
    >


  export type CourseEnquirySelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    referenceCode?: boolean
    studentName?: boolean
    parentName?: boolean
    phone?: boolean
    email?: boolean
    country?: boolean
    city?: boolean
    classLevel?: boolean
    stream?: boolean
    board?: boolean
    preferredPlan?: boolean
    schoolName?: boolean
    preferredCallTime?: boolean
    status?: boolean
    assignedCounsellor?: boolean
    notes?: boolean
    utmSource?: boolean
    utmMedium?: boolean
    utmCampaign?: boolean
    referrer?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    followUps?: boolean | CourseEnquiry$followUpsArgs<ExtArgs>
    _count?: boolean | CourseEnquiryCountOutputTypeDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["courseEnquiry"]>

  export type CourseEnquirySelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    referenceCode?: boolean
    studentName?: boolean
    parentName?: boolean
    phone?: boolean
    email?: boolean
    country?: boolean
    city?: boolean
    classLevel?: boolean
    stream?: boolean
    board?: boolean
    preferredPlan?: boolean
    schoolName?: boolean
    preferredCallTime?: boolean
    status?: boolean
    assignedCounsellor?: boolean
    notes?: boolean
    utmSource?: boolean
    utmMedium?: boolean
    utmCampaign?: boolean
    referrer?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }, ExtArgs["result"]["courseEnquiry"]>

  export type CourseEnquirySelectScalar = {
    id?: boolean
    referenceCode?: boolean
    studentName?: boolean
    parentName?: boolean
    phone?: boolean
    email?: boolean
    country?: boolean
    city?: boolean
    classLevel?: boolean
    stream?: boolean
    board?: boolean
    preferredPlan?: boolean
    schoolName?: boolean
    preferredCallTime?: boolean
    status?: boolean
    assignedCounsellor?: boolean
    notes?: boolean
    utmSource?: boolean
    utmMedium?: boolean
    utmCampaign?: boolean
    referrer?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }

  export type CourseEnquiryInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    followUps?: boolean | CourseEnquiry$followUpsArgs<ExtArgs>
    _count?: boolean | CourseEnquiryCountOutputTypeDefaultArgs<ExtArgs>
  }
  export type CourseEnquiryIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {}

  export type $CourseEnquiryPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "CourseEnquiry"
    objects: {
      followUps: Prisma.$EnquiryFollowUpPayload<ExtArgs>[]
    }
    scalars: $Extensions.GetPayloadResult<{
      id: string
      referenceCode: string
      studentName: string
      parentName: string
      phone: string
      email: string | null
      country: string
      city: string | null
      classLevel: string
      stream: string
      board: string
      preferredPlan: string
      schoolName: string | null
      preferredCallTime: string | null
      status: string
      assignedCounsellor: string | null
      notes: string | null
      utmSource: string | null
      utmMedium: string | null
      utmCampaign: string | null
      referrer: string | null
      createdAt: Date
      updatedAt: Date
    }, ExtArgs["result"]["courseEnquiry"]>
    composites: {}
  }

  type CourseEnquiryGetPayload<S extends boolean | null | undefined | CourseEnquiryDefaultArgs> = $Result.GetResult<Prisma.$CourseEnquiryPayload, S>

  type CourseEnquiryCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = 
    Omit<CourseEnquiryFindManyArgs, 'select' | 'include' | 'distinct'> & {
      select?: CourseEnquiryCountAggregateInputType | true
    }

  export interface CourseEnquiryDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['CourseEnquiry'], meta: { name: 'CourseEnquiry' } }
    /**
     * Find zero or one CourseEnquiry that matches the filter.
     * @param {CourseEnquiryFindUniqueArgs} args - Arguments to find a CourseEnquiry
     * @example
     * // Get one CourseEnquiry
     * const courseEnquiry = await prisma.courseEnquiry.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends CourseEnquiryFindUniqueArgs>(args: SelectSubset<T, CourseEnquiryFindUniqueArgs<ExtArgs>>): Prisma__CourseEnquiryClient<$Result.GetResult<Prisma.$CourseEnquiryPayload<ExtArgs>, T, "findUnique"> | null, null, ExtArgs>

    /**
     * Find one CourseEnquiry that matches the filter or throw an error with `error.code='P2025'` 
     * if no matches were found.
     * @param {CourseEnquiryFindUniqueOrThrowArgs} args - Arguments to find a CourseEnquiry
     * @example
     * // Get one CourseEnquiry
     * const courseEnquiry = await prisma.courseEnquiry.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends CourseEnquiryFindUniqueOrThrowArgs>(args: SelectSubset<T, CourseEnquiryFindUniqueOrThrowArgs<ExtArgs>>): Prisma__CourseEnquiryClient<$Result.GetResult<Prisma.$CourseEnquiryPayload<ExtArgs>, T, "findUniqueOrThrow">, never, ExtArgs>

    /**
     * Find the first CourseEnquiry that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CourseEnquiryFindFirstArgs} args - Arguments to find a CourseEnquiry
     * @example
     * // Get one CourseEnquiry
     * const courseEnquiry = await prisma.courseEnquiry.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends CourseEnquiryFindFirstArgs>(args?: SelectSubset<T, CourseEnquiryFindFirstArgs<ExtArgs>>): Prisma__CourseEnquiryClient<$Result.GetResult<Prisma.$CourseEnquiryPayload<ExtArgs>, T, "findFirst"> | null, null, ExtArgs>

    /**
     * Find the first CourseEnquiry that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CourseEnquiryFindFirstOrThrowArgs} args - Arguments to find a CourseEnquiry
     * @example
     * // Get one CourseEnquiry
     * const courseEnquiry = await prisma.courseEnquiry.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends CourseEnquiryFindFirstOrThrowArgs>(args?: SelectSubset<T, CourseEnquiryFindFirstOrThrowArgs<ExtArgs>>): Prisma__CourseEnquiryClient<$Result.GetResult<Prisma.$CourseEnquiryPayload<ExtArgs>, T, "findFirstOrThrow">, never, ExtArgs>

    /**
     * Find zero or more CourseEnquiries that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CourseEnquiryFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all CourseEnquiries
     * const courseEnquiries = await prisma.courseEnquiry.findMany()
     * 
     * // Get first 10 CourseEnquiries
     * const courseEnquiries = await prisma.courseEnquiry.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const courseEnquiryWithIdOnly = await prisma.courseEnquiry.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends CourseEnquiryFindManyArgs>(args?: SelectSubset<T, CourseEnquiryFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$CourseEnquiryPayload<ExtArgs>, T, "findMany">>

    /**
     * Create a CourseEnquiry.
     * @param {CourseEnquiryCreateArgs} args - Arguments to create a CourseEnquiry.
     * @example
     * // Create one CourseEnquiry
     * const CourseEnquiry = await prisma.courseEnquiry.create({
     *   data: {
     *     // ... data to create a CourseEnquiry
     *   }
     * })
     * 
     */
    create<T extends CourseEnquiryCreateArgs>(args: SelectSubset<T, CourseEnquiryCreateArgs<ExtArgs>>): Prisma__CourseEnquiryClient<$Result.GetResult<Prisma.$CourseEnquiryPayload<ExtArgs>, T, "create">, never, ExtArgs>

    /**
     * Create many CourseEnquiries.
     * @param {CourseEnquiryCreateManyArgs} args - Arguments to create many CourseEnquiries.
     * @example
     * // Create many CourseEnquiries
     * const courseEnquiry = await prisma.courseEnquiry.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends CourseEnquiryCreateManyArgs>(args?: SelectSubset<T, CourseEnquiryCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many CourseEnquiries and returns the data saved in the database.
     * @param {CourseEnquiryCreateManyAndReturnArgs} args - Arguments to create many CourseEnquiries.
     * @example
     * // Create many CourseEnquiries
     * const courseEnquiry = await prisma.courseEnquiry.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many CourseEnquiries and only return the `id`
     * const courseEnquiryWithIdOnly = await prisma.courseEnquiry.createManyAndReturn({ 
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends CourseEnquiryCreateManyAndReturnArgs>(args?: SelectSubset<T, CourseEnquiryCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$CourseEnquiryPayload<ExtArgs>, T, "createManyAndReturn">>

    /**
     * Delete a CourseEnquiry.
     * @param {CourseEnquiryDeleteArgs} args - Arguments to delete one CourseEnquiry.
     * @example
     * // Delete one CourseEnquiry
     * const CourseEnquiry = await prisma.courseEnquiry.delete({
     *   where: {
     *     // ... filter to delete one CourseEnquiry
     *   }
     * })
     * 
     */
    delete<T extends CourseEnquiryDeleteArgs>(args: SelectSubset<T, CourseEnquiryDeleteArgs<ExtArgs>>): Prisma__CourseEnquiryClient<$Result.GetResult<Prisma.$CourseEnquiryPayload<ExtArgs>, T, "delete">, never, ExtArgs>

    /**
     * Update one CourseEnquiry.
     * @param {CourseEnquiryUpdateArgs} args - Arguments to update one CourseEnquiry.
     * @example
     * // Update one CourseEnquiry
     * const courseEnquiry = await prisma.courseEnquiry.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends CourseEnquiryUpdateArgs>(args: SelectSubset<T, CourseEnquiryUpdateArgs<ExtArgs>>): Prisma__CourseEnquiryClient<$Result.GetResult<Prisma.$CourseEnquiryPayload<ExtArgs>, T, "update">, never, ExtArgs>

    /**
     * Delete zero or more CourseEnquiries.
     * @param {CourseEnquiryDeleteManyArgs} args - Arguments to filter CourseEnquiries to delete.
     * @example
     * // Delete a few CourseEnquiries
     * const { count } = await prisma.courseEnquiry.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends CourseEnquiryDeleteManyArgs>(args?: SelectSubset<T, CourseEnquiryDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more CourseEnquiries.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CourseEnquiryUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many CourseEnquiries
     * const courseEnquiry = await prisma.courseEnquiry.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends CourseEnquiryUpdateManyArgs>(args: SelectSubset<T, CourseEnquiryUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create or update one CourseEnquiry.
     * @param {CourseEnquiryUpsertArgs} args - Arguments to update or create a CourseEnquiry.
     * @example
     * // Update or create a CourseEnquiry
     * const courseEnquiry = await prisma.courseEnquiry.upsert({
     *   create: {
     *     // ... data to create a CourseEnquiry
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the CourseEnquiry we want to update
     *   }
     * })
     */
    upsert<T extends CourseEnquiryUpsertArgs>(args: SelectSubset<T, CourseEnquiryUpsertArgs<ExtArgs>>): Prisma__CourseEnquiryClient<$Result.GetResult<Prisma.$CourseEnquiryPayload<ExtArgs>, T, "upsert">, never, ExtArgs>


    /**
     * Count the number of CourseEnquiries.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CourseEnquiryCountArgs} args - Arguments to filter CourseEnquiries to count.
     * @example
     * // Count the number of CourseEnquiries
     * const count = await prisma.courseEnquiry.count({
     *   where: {
     *     // ... the filter for the CourseEnquiries we want to count
     *   }
     * })
    **/
    count<T extends CourseEnquiryCountArgs>(
      args?: Subset<T, CourseEnquiryCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], CourseEnquiryCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a CourseEnquiry.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CourseEnquiryAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends CourseEnquiryAggregateArgs>(args: Subset<T, CourseEnquiryAggregateArgs>): Prisma.PrismaPromise<GetCourseEnquiryAggregateType<T>>

    /**
     * Group by CourseEnquiry.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CourseEnquiryGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends CourseEnquiryGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: CourseEnquiryGroupByArgs['orderBy'] }
        : { orderBy?: CourseEnquiryGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, CourseEnquiryGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetCourseEnquiryGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the CourseEnquiry model
   */
  readonly fields: CourseEnquiryFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for CourseEnquiry.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__CourseEnquiryClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    followUps<T extends CourseEnquiry$followUpsArgs<ExtArgs> = {}>(args?: Subset<T, CourseEnquiry$followUpsArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$EnquiryFollowUpPayload<ExtArgs>, T, "findMany"> | Null>
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the CourseEnquiry model
   */ 
  interface CourseEnquiryFieldRefs {
    readonly id: FieldRef<"CourseEnquiry", 'String'>
    readonly referenceCode: FieldRef<"CourseEnquiry", 'String'>
    readonly studentName: FieldRef<"CourseEnquiry", 'String'>
    readonly parentName: FieldRef<"CourseEnquiry", 'String'>
    readonly phone: FieldRef<"CourseEnquiry", 'String'>
    readonly email: FieldRef<"CourseEnquiry", 'String'>
    readonly country: FieldRef<"CourseEnquiry", 'String'>
    readonly city: FieldRef<"CourseEnquiry", 'String'>
    readonly classLevel: FieldRef<"CourseEnquiry", 'String'>
    readonly stream: FieldRef<"CourseEnquiry", 'String'>
    readonly board: FieldRef<"CourseEnquiry", 'String'>
    readonly preferredPlan: FieldRef<"CourseEnquiry", 'String'>
    readonly schoolName: FieldRef<"CourseEnquiry", 'String'>
    readonly preferredCallTime: FieldRef<"CourseEnquiry", 'String'>
    readonly status: FieldRef<"CourseEnquiry", 'String'>
    readonly assignedCounsellor: FieldRef<"CourseEnquiry", 'String'>
    readonly notes: FieldRef<"CourseEnquiry", 'String'>
    readonly utmSource: FieldRef<"CourseEnquiry", 'String'>
    readonly utmMedium: FieldRef<"CourseEnquiry", 'String'>
    readonly utmCampaign: FieldRef<"CourseEnquiry", 'String'>
    readonly referrer: FieldRef<"CourseEnquiry", 'String'>
    readonly createdAt: FieldRef<"CourseEnquiry", 'DateTime'>
    readonly updatedAt: FieldRef<"CourseEnquiry", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * CourseEnquiry findUnique
   */
  export type CourseEnquiryFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CourseEnquiry
     */
    select?: CourseEnquirySelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CourseEnquiryInclude<ExtArgs> | null
    /**
     * Filter, which CourseEnquiry to fetch.
     */
    where: CourseEnquiryWhereUniqueInput
  }

  /**
   * CourseEnquiry findUniqueOrThrow
   */
  export type CourseEnquiryFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CourseEnquiry
     */
    select?: CourseEnquirySelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CourseEnquiryInclude<ExtArgs> | null
    /**
     * Filter, which CourseEnquiry to fetch.
     */
    where: CourseEnquiryWhereUniqueInput
  }

  /**
   * CourseEnquiry findFirst
   */
  export type CourseEnquiryFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CourseEnquiry
     */
    select?: CourseEnquirySelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CourseEnquiryInclude<ExtArgs> | null
    /**
     * Filter, which CourseEnquiry to fetch.
     */
    where?: CourseEnquiryWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of CourseEnquiries to fetch.
     */
    orderBy?: CourseEnquiryOrderByWithRelationInput | CourseEnquiryOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for CourseEnquiries.
     */
    cursor?: CourseEnquiryWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` CourseEnquiries from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` CourseEnquiries.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of CourseEnquiries.
     */
    distinct?: CourseEnquiryScalarFieldEnum | CourseEnquiryScalarFieldEnum[]
  }

  /**
   * CourseEnquiry findFirstOrThrow
   */
  export type CourseEnquiryFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CourseEnquiry
     */
    select?: CourseEnquirySelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CourseEnquiryInclude<ExtArgs> | null
    /**
     * Filter, which CourseEnquiry to fetch.
     */
    where?: CourseEnquiryWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of CourseEnquiries to fetch.
     */
    orderBy?: CourseEnquiryOrderByWithRelationInput | CourseEnquiryOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for CourseEnquiries.
     */
    cursor?: CourseEnquiryWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` CourseEnquiries from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` CourseEnquiries.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of CourseEnquiries.
     */
    distinct?: CourseEnquiryScalarFieldEnum | CourseEnquiryScalarFieldEnum[]
  }

  /**
   * CourseEnquiry findMany
   */
  export type CourseEnquiryFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CourseEnquiry
     */
    select?: CourseEnquirySelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CourseEnquiryInclude<ExtArgs> | null
    /**
     * Filter, which CourseEnquiries to fetch.
     */
    where?: CourseEnquiryWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of CourseEnquiries to fetch.
     */
    orderBy?: CourseEnquiryOrderByWithRelationInput | CourseEnquiryOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing CourseEnquiries.
     */
    cursor?: CourseEnquiryWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` CourseEnquiries from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` CourseEnquiries.
     */
    skip?: number
    distinct?: CourseEnquiryScalarFieldEnum | CourseEnquiryScalarFieldEnum[]
  }

  /**
   * CourseEnquiry create
   */
  export type CourseEnquiryCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CourseEnquiry
     */
    select?: CourseEnquirySelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CourseEnquiryInclude<ExtArgs> | null
    /**
     * The data needed to create a CourseEnquiry.
     */
    data: XOR<CourseEnquiryCreateInput, CourseEnquiryUncheckedCreateInput>
  }

  /**
   * CourseEnquiry createMany
   */
  export type CourseEnquiryCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many CourseEnquiries.
     */
    data: CourseEnquiryCreateManyInput | CourseEnquiryCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * CourseEnquiry createManyAndReturn
   */
  export type CourseEnquiryCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CourseEnquiry
     */
    select?: CourseEnquirySelectCreateManyAndReturn<ExtArgs> | null
    /**
     * The data used to create many CourseEnquiries.
     */
    data: CourseEnquiryCreateManyInput | CourseEnquiryCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * CourseEnquiry update
   */
  export type CourseEnquiryUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CourseEnquiry
     */
    select?: CourseEnquirySelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CourseEnquiryInclude<ExtArgs> | null
    /**
     * The data needed to update a CourseEnquiry.
     */
    data: XOR<CourseEnquiryUpdateInput, CourseEnquiryUncheckedUpdateInput>
    /**
     * Choose, which CourseEnquiry to update.
     */
    where: CourseEnquiryWhereUniqueInput
  }

  /**
   * CourseEnquiry updateMany
   */
  export type CourseEnquiryUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update CourseEnquiries.
     */
    data: XOR<CourseEnquiryUpdateManyMutationInput, CourseEnquiryUncheckedUpdateManyInput>
    /**
     * Filter which CourseEnquiries to update
     */
    where?: CourseEnquiryWhereInput
  }

  /**
   * CourseEnquiry upsert
   */
  export type CourseEnquiryUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CourseEnquiry
     */
    select?: CourseEnquirySelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CourseEnquiryInclude<ExtArgs> | null
    /**
     * The filter to search for the CourseEnquiry to update in case it exists.
     */
    where: CourseEnquiryWhereUniqueInput
    /**
     * In case the CourseEnquiry found by the `where` argument doesn't exist, create a new CourseEnquiry with this data.
     */
    create: XOR<CourseEnquiryCreateInput, CourseEnquiryUncheckedCreateInput>
    /**
     * In case the CourseEnquiry was found with the provided `where` argument, update it with this data.
     */
    update: XOR<CourseEnquiryUpdateInput, CourseEnquiryUncheckedUpdateInput>
  }

  /**
   * CourseEnquiry delete
   */
  export type CourseEnquiryDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CourseEnquiry
     */
    select?: CourseEnquirySelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CourseEnquiryInclude<ExtArgs> | null
    /**
     * Filter which CourseEnquiry to delete.
     */
    where: CourseEnquiryWhereUniqueInput
  }

  /**
   * CourseEnquiry deleteMany
   */
  export type CourseEnquiryDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which CourseEnquiries to delete
     */
    where?: CourseEnquiryWhereInput
  }

  /**
   * CourseEnquiry.followUps
   */
  export type CourseEnquiry$followUpsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the EnquiryFollowUp
     */
    select?: EnquiryFollowUpSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: EnquiryFollowUpInclude<ExtArgs> | null
    where?: EnquiryFollowUpWhereInput
    orderBy?: EnquiryFollowUpOrderByWithRelationInput | EnquiryFollowUpOrderByWithRelationInput[]
    cursor?: EnquiryFollowUpWhereUniqueInput
    take?: number
    skip?: number
    distinct?: EnquiryFollowUpScalarFieldEnum | EnquiryFollowUpScalarFieldEnum[]
  }

  /**
   * CourseEnquiry without action
   */
  export type CourseEnquiryDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CourseEnquiry
     */
    select?: CourseEnquirySelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CourseEnquiryInclude<ExtArgs> | null
  }


  /**
   * Model EnquiryFollowUp
   */

  export type AggregateEnquiryFollowUp = {
    _count: EnquiryFollowUpCountAggregateOutputType | null
    _min: EnquiryFollowUpMinAggregateOutputType | null
    _max: EnquiryFollowUpMaxAggregateOutputType | null
  }

  export type EnquiryFollowUpMinAggregateOutputType = {
    id: string | null
    enquiryId: string | null
    counsellorName: string | null
    channel: string | null
    outcome: string | null
    remarks: string | null
    nextFollowUpAt: Date | null
    createdAt: Date | null
  }

  export type EnquiryFollowUpMaxAggregateOutputType = {
    id: string | null
    enquiryId: string | null
    counsellorName: string | null
    channel: string | null
    outcome: string | null
    remarks: string | null
    nextFollowUpAt: Date | null
    createdAt: Date | null
  }

  export type EnquiryFollowUpCountAggregateOutputType = {
    id: number
    enquiryId: number
    counsellorName: number
    channel: number
    outcome: number
    remarks: number
    nextFollowUpAt: number
    createdAt: number
    _all: number
  }


  export type EnquiryFollowUpMinAggregateInputType = {
    id?: true
    enquiryId?: true
    counsellorName?: true
    channel?: true
    outcome?: true
    remarks?: true
    nextFollowUpAt?: true
    createdAt?: true
  }

  export type EnquiryFollowUpMaxAggregateInputType = {
    id?: true
    enquiryId?: true
    counsellorName?: true
    channel?: true
    outcome?: true
    remarks?: true
    nextFollowUpAt?: true
    createdAt?: true
  }

  export type EnquiryFollowUpCountAggregateInputType = {
    id?: true
    enquiryId?: true
    counsellorName?: true
    channel?: true
    outcome?: true
    remarks?: true
    nextFollowUpAt?: true
    createdAt?: true
    _all?: true
  }

  export type EnquiryFollowUpAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which EnquiryFollowUp to aggregate.
     */
    where?: EnquiryFollowUpWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of EnquiryFollowUps to fetch.
     */
    orderBy?: EnquiryFollowUpOrderByWithRelationInput | EnquiryFollowUpOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: EnquiryFollowUpWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` EnquiryFollowUps from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` EnquiryFollowUps.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned EnquiryFollowUps
    **/
    _count?: true | EnquiryFollowUpCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: EnquiryFollowUpMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: EnquiryFollowUpMaxAggregateInputType
  }

  export type GetEnquiryFollowUpAggregateType<T extends EnquiryFollowUpAggregateArgs> = {
        [P in keyof T & keyof AggregateEnquiryFollowUp]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateEnquiryFollowUp[P]>
      : GetScalarType<T[P], AggregateEnquiryFollowUp[P]>
  }




  export type EnquiryFollowUpGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: EnquiryFollowUpWhereInput
    orderBy?: EnquiryFollowUpOrderByWithAggregationInput | EnquiryFollowUpOrderByWithAggregationInput[]
    by: EnquiryFollowUpScalarFieldEnum[] | EnquiryFollowUpScalarFieldEnum
    having?: EnquiryFollowUpScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: EnquiryFollowUpCountAggregateInputType | true
    _min?: EnquiryFollowUpMinAggregateInputType
    _max?: EnquiryFollowUpMaxAggregateInputType
  }

  export type EnquiryFollowUpGroupByOutputType = {
    id: string
    enquiryId: string
    counsellorName: string
    channel: string
    outcome: string
    remarks: string | null
    nextFollowUpAt: Date | null
    createdAt: Date
    _count: EnquiryFollowUpCountAggregateOutputType | null
    _min: EnquiryFollowUpMinAggregateOutputType | null
    _max: EnquiryFollowUpMaxAggregateOutputType | null
  }

  type GetEnquiryFollowUpGroupByPayload<T extends EnquiryFollowUpGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<EnquiryFollowUpGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof EnquiryFollowUpGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], EnquiryFollowUpGroupByOutputType[P]>
            : GetScalarType<T[P], EnquiryFollowUpGroupByOutputType[P]>
        }
      >
    >


  export type EnquiryFollowUpSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    enquiryId?: boolean
    counsellorName?: boolean
    channel?: boolean
    outcome?: boolean
    remarks?: boolean
    nextFollowUpAt?: boolean
    createdAt?: boolean
    enquiry?: boolean | CourseEnquiryDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["enquiryFollowUp"]>

  export type EnquiryFollowUpSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    enquiryId?: boolean
    counsellorName?: boolean
    channel?: boolean
    outcome?: boolean
    remarks?: boolean
    nextFollowUpAt?: boolean
    createdAt?: boolean
    enquiry?: boolean | CourseEnquiryDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["enquiryFollowUp"]>

  export type EnquiryFollowUpSelectScalar = {
    id?: boolean
    enquiryId?: boolean
    counsellorName?: boolean
    channel?: boolean
    outcome?: boolean
    remarks?: boolean
    nextFollowUpAt?: boolean
    createdAt?: boolean
  }

  export type EnquiryFollowUpInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    enquiry?: boolean | CourseEnquiryDefaultArgs<ExtArgs>
  }
  export type EnquiryFollowUpIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    enquiry?: boolean | CourseEnquiryDefaultArgs<ExtArgs>
  }

  export type $EnquiryFollowUpPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "EnquiryFollowUp"
    objects: {
      enquiry: Prisma.$CourseEnquiryPayload<ExtArgs>
    }
    scalars: $Extensions.GetPayloadResult<{
      id: string
      enquiryId: string
      counsellorName: string
      channel: string
      outcome: string
      remarks: string | null
      nextFollowUpAt: Date | null
      createdAt: Date
    }, ExtArgs["result"]["enquiryFollowUp"]>
    composites: {}
  }

  type EnquiryFollowUpGetPayload<S extends boolean | null | undefined | EnquiryFollowUpDefaultArgs> = $Result.GetResult<Prisma.$EnquiryFollowUpPayload, S>

  type EnquiryFollowUpCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = 
    Omit<EnquiryFollowUpFindManyArgs, 'select' | 'include' | 'distinct'> & {
      select?: EnquiryFollowUpCountAggregateInputType | true
    }

  export interface EnquiryFollowUpDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['EnquiryFollowUp'], meta: { name: 'EnquiryFollowUp' } }
    /**
     * Find zero or one EnquiryFollowUp that matches the filter.
     * @param {EnquiryFollowUpFindUniqueArgs} args - Arguments to find a EnquiryFollowUp
     * @example
     * // Get one EnquiryFollowUp
     * const enquiryFollowUp = await prisma.enquiryFollowUp.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends EnquiryFollowUpFindUniqueArgs>(args: SelectSubset<T, EnquiryFollowUpFindUniqueArgs<ExtArgs>>): Prisma__EnquiryFollowUpClient<$Result.GetResult<Prisma.$EnquiryFollowUpPayload<ExtArgs>, T, "findUnique"> | null, null, ExtArgs>

    /**
     * Find one EnquiryFollowUp that matches the filter or throw an error with `error.code='P2025'` 
     * if no matches were found.
     * @param {EnquiryFollowUpFindUniqueOrThrowArgs} args - Arguments to find a EnquiryFollowUp
     * @example
     * // Get one EnquiryFollowUp
     * const enquiryFollowUp = await prisma.enquiryFollowUp.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends EnquiryFollowUpFindUniqueOrThrowArgs>(args: SelectSubset<T, EnquiryFollowUpFindUniqueOrThrowArgs<ExtArgs>>): Prisma__EnquiryFollowUpClient<$Result.GetResult<Prisma.$EnquiryFollowUpPayload<ExtArgs>, T, "findUniqueOrThrow">, never, ExtArgs>

    /**
     * Find the first EnquiryFollowUp that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {EnquiryFollowUpFindFirstArgs} args - Arguments to find a EnquiryFollowUp
     * @example
     * // Get one EnquiryFollowUp
     * const enquiryFollowUp = await prisma.enquiryFollowUp.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends EnquiryFollowUpFindFirstArgs>(args?: SelectSubset<T, EnquiryFollowUpFindFirstArgs<ExtArgs>>): Prisma__EnquiryFollowUpClient<$Result.GetResult<Prisma.$EnquiryFollowUpPayload<ExtArgs>, T, "findFirst"> | null, null, ExtArgs>

    /**
     * Find the first EnquiryFollowUp that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {EnquiryFollowUpFindFirstOrThrowArgs} args - Arguments to find a EnquiryFollowUp
     * @example
     * // Get one EnquiryFollowUp
     * const enquiryFollowUp = await prisma.enquiryFollowUp.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends EnquiryFollowUpFindFirstOrThrowArgs>(args?: SelectSubset<T, EnquiryFollowUpFindFirstOrThrowArgs<ExtArgs>>): Prisma__EnquiryFollowUpClient<$Result.GetResult<Prisma.$EnquiryFollowUpPayload<ExtArgs>, T, "findFirstOrThrow">, never, ExtArgs>

    /**
     * Find zero or more EnquiryFollowUps that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {EnquiryFollowUpFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all EnquiryFollowUps
     * const enquiryFollowUps = await prisma.enquiryFollowUp.findMany()
     * 
     * // Get first 10 EnquiryFollowUps
     * const enquiryFollowUps = await prisma.enquiryFollowUp.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const enquiryFollowUpWithIdOnly = await prisma.enquiryFollowUp.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends EnquiryFollowUpFindManyArgs>(args?: SelectSubset<T, EnquiryFollowUpFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$EnquiryFollowUpPayload<ExtArgs>, T, "findMany">>

    /**
     * Create a EnquiryFollowUp.
     * @param {EnquiryFollowUpCreateArgs} args - Arguments to create a EnquiryFollowUp.
     * @example
     * // Create one EnquiryFollowUp
     * const EnquiryFollowUp = await prisma.enquiryFollowUp.create({
     *   data: {
     *     // ... data to create a EnquiryFollowUp
     *   }
     * })
     * 
     */
    create<T extends EnquiryFollowUpCreateArgs>(args: SelectSubset<T, EnquiryFollowUpCreateArgs<ExtArgs>>): Prisma__EnquiryFollowUpClient<$Result.GetResult<Prisma.$EnquiryFollowUpPayload<ExtArgs>, T, "create">, never, ExtArgs>

    /**
     * Create many EnquiryFollowUps.
     * @param {EnquiryFollowUpCreateManyArgs} args - Arguments to create many EnquiryFollowUps.
     * @example
     * // Create many EnquiryFollowUps
     * const enquiryFollowUp = await prisma.enquiryFollowUp.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends EnquiryFollowUpCreateManyArgs>(args?: SelectSubset<T, EnquiryFollowUpCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many EnquiryFollowUps and returns the data saved in the database.
     * @param {EnquiryFollowUpCreateManyAndReturnArgs} args - Arguments to create many EnquiryFollowUps.
     * @example
     * // Create many EnquiryFollowUps
     * const enquiryFollowUp = await prisma.enquiryFollowUp.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many EnquiryFollowUps and only return the `id`
     * const enquiryFollowUpWithIdOnly = await prisma.enquiryFollowUp.createManyAndReturn({ 
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends EnquiryFollowUpCreateManyAndReturnArgs>(args?: SelectSubset<T, EnquiryFollowUpCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$EnquiryFollowUpPayload<ExtArgs>, T, "createManyAndReturn">>

    /**
     * Delete a EnquiryFollowUp.
     * @param {EnquiryFollowUpDeleteArgs} args - Arguments to delete one EnquiryFollowUp.
     * @example
     * // Delete one EnquiryFollowUp
     * const EnquiryFollowUp = await prisma.enquiryFollowUp.delete({
     *   where: {
     *     // ... filter to delete one EnquiryFollowUp
     *   }
     * })
     * 
     */
    delete<T extends EnquiryFollowUpDeleteArgs>(args: SelectSubset<T, EnquiryFollowUpDeleteArgs<ExtArgs>>): Prisma__EnquiryFollowUpClient<$Result.GetResult<Prisma.$EnquiryFollowUpPayload<ExtArgs>, T, "delete">, never, ExtArgs>

    /**
     * Update one EnquiryFollowUp.
     * @param {EnquiryFollowUpUpdateArgs} args - Arguments to update one EnquiryFollowUp.
     * @example
     * // Update one EnquiryFollowUp
     * const enquiryFollowUp = await prisma.enquiryFollowUp.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends EnquiryFollowUpUpdateArgs>(args: SelectSubset<T, EnquiryFollowUpUpdateArgs<ExtArgs>>): Prisma__EnquiryFollowUpClient<$Result.GetResult<Prisma.$EnquiryFollowUpPayload<ExtArgs>, T, "update">, never, ExtArgs>

    /**
     * Delete zero or more EnquiryFollowUps.
     * @param {EnquiryFollowUpDeleteManyArgs} args - Arguments to filter EnquiryFollowUps to delete.
     * @example
     * // Delete a few EnquiryFollowUps
     * const { count } = await prisma.enquiryFollowUp.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends EnquiryFollowUpDeleteManyArgs>(args?: SelectSubset<T, EnquiryFollowUpDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more EnquiryFollowUps.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {EnquiryFollowUpUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many EnquiryFollowUps
     * const enquiryFollowUp = await prisma.enquiryFollowUp.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends EnquiryFollowUpUpdateManyArgs>(args: SelectSubset<T, EnquiryFollowUpUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create or update one EnquiryFollowUp.
     * @param {EnquiryFollowUpUpsertArgs} args - Arguments to update or create a EnquiryFollowUp.
     * @example
     * // Update or create a EnquiryFollowUp
     * const enquiryFollowUp = await prisma.enquiryFollowUp.upsert({
     *   create: {
     *     // ... data to create a EnquiryFollowUp
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the EnquiryFollowUp we want to update
     *   }
     * })
     */
    upsert<T extends EnquiryFollowUpUpsertArgs>(args: SelectSubset<T, EnquiryFollowUpUpsertArgs<ExtArgs>>): Prisma__EnquiryFollowUpClient<$Result.GetResult<Prisma.$EnquiryFollowUpPayload<ExtArgs>, T, "upsert">, never, ExtArgs>


    /**
     * Count the number of EnquiryFollowUps.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {EnquiryFollowUpCountArgs} args - Arguments to filter EnquiryFollowUps to count.
     * @example
     * // Count the number of EnquiryFollowUps
     * const count = await prisma.enquiryFollowUp.count({
     *   where: {
     *     // ... the filter for the EnquiryFollowUps we want to count
     *   }
     * })
    **/
    count<T extends EnquiryFollowUpCountArgs>(
      args?: Subset<T, EnquiryFollowUpCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], EnquiryFollowUpCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a EnquiryFollowUp.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {EnquiryFollowUpAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends EnquiryFollowUpAggregateArgs>(args: Subset<T, EnquiryFollowUpAggregateArgs>): Prisma.PrismaPromise<GetEnquiryFollowUpAggregateType<T>>

    /**
     * Group by EnquiryFollowUp.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {EnquiryFollowUpGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends EnquiryFollowUpGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: EnquiryFollowUpGroupByArgs['orderBy'] }
        : { orderBy?: EnquiryFollowUpGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, EnquiryFollowUpGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetEnquiryFollowUpGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the EnquiryFollowUp model
   */
  readonly fields: EnquiryFollowUpFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for EnquiryFollowUp.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__EnquiryFollowUpClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    enquiry<T extends CourseEnquiryDefaultArgs<ExtArgs> = {}>(args?: Subset<T, CourseEnquiryDefaultArgs<ExtArgs>>): Prisma__CourseEnquiryClient<$Result.GetResult<Prisma.$CourseEnquiryPayload<ExtArgs>, T, "findUniqueOrThrow"> | Null, Null, ExtArgs>
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the EnquiryFollowUp model
   */ 
  interface EnquiryFollowUpFieldRefs {
    readonly id: FieldRef<"EnquiryFollowUp", 'String'>
    readonly enquiryId: FieldRef<"EnquiryFollowUp", 'String'>
    readonly counsellorName: FieldRef<"EnquiryFollowUp", 'String'>
    readonly channel: FieldRef<"EnquiryFollowUp", 'String'>
    readonly outcome: FieldRef<"EnquiryFollowUp", 'String'>
    readonly remarks: FieldRef<"EnquiryFollowUp", 'String'>
    readonly nextFollowUpAt: FieldRef<"EnquiryFollowUp", 'DateTime'>
    readonly createdAt: FieldRef<"EnquiryFollowUp", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * EnquiryFollowUp findUnique
   */
  export type EnquiryFollowUpFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the EnquiryFollowUp
     */
    select?: EnquiryFollowUpSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: EnquiryFollowUpInclude<ExtArgs> | null
    /**
     * Filter, which EnquiryFollowUp to fetch.
     */
    where: EnquiryFollowUpWhereUniqueInput
  }

  /**
   * EnquiryFollowUp findUniqueOrThrow
   */
  export type EnquiryFollowUpFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the EnquiryFollowUp
     */
    select?: EnquiryFollowUpSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: EnquiryFollowUpInclude<ExtArgs> | null
    /**
     * Filter, which EnquiryFollowUp to fetch.
     */
    where: EnquiryFollowUpWhereUniqueInput
  }

  /**
   * EnquiryFollowUp findFirst
   */
  export type EnquiryFollowUpFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the EnquiryFollowUp
     */
    select?: EnquiryFollowUpSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: EnquiryFollowUpInclude<ExtArgs> | null
    /**
     * Filter, which EnquiryFollowUp to fetch.
     */
    where?: EnquiryFollowUpWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of EnquiryFollowUps to fetch.
     */
    orderBy?: EnquiryFollowUpOrderByWithRelationInput | EnquiryFollowUpOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for EnquiryFollowUps.
     */
    cursor?: EnquiryFollowUpWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` EnquiryFollowUps from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` EnquiryFollowUps.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of EnquiryFollowUps.
     */
    distinct?: EnquiryFollowUpScalarFieldEnum | EnquiryFollowUpScalarFieldEnum[]
  }

  /**
   * EnquiryFollowUp findFirstOrThrow
   */
  export type EnquiryFollowUpFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the EnquiryFollowUp
     */
    select?: EnquiryFollowUpSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: EnquiryFollowUpInclude<ExtArgs> | null
    /**
     * Filter, which EnquiryFollowUp to fetch.
     */
    where?: EnquiryFollowUpWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of EnquiryFollowUps to fetch.
     */
    orderBy?: EnquiryFollowUpOrderByWithRelationInput | EnquiryFollowUpOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for EnquiryFollowUps.
     */
    cursor?: EnquiryFollowUpWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` EnquiryFollowUps from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` EnquiryFollowUps.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of EnquiryFollowUps.
     */
    distinct?: EnquiryFollowUpScalarFieldEnum | EnquiryFollowUpScalarFieldEnum[]
  }

  /**
   * EnquiryFollowUp findMany
   */
  export type EnquiryFollowUpFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the EnquiryFollowUp
     */
    select?: EnquiryFollowUpSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: EnquiryFollowUpInclude<ExtArgs> | null
    /**
     * Filter, which EnquiryFollowUps to fetch.
     */
    where?: EnquiryFollowUpWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of EnquiryFollowUps to fetch.
     */
    orderBy?: EnquiryFollowUpOrderByWithRelationInput | EnquiryFollowUpOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing EnquiryFollowUps.
     */
    cursor?: EnquiryFollowUpWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` EnquiryFollowUps from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` EnquiryFollowUps.
     */
    skip?: number
    distinct?: EnquiryFollowUpScalarFieldEnum | EnquiryFollowUpScalarFieldEnum[]
  }

  /**
   * EnquiryFollowUp create
   */
  export type EnquiryFollowUpCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the EnquiryFollowUp
     */
    select?: EnquiryFollowUpSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: EnquiryFollowUpInclude<ExtArgs> | null
    /**
     * The data needed to create a EnquiryFollowUp.
     */
    data: XOR<EnquiryFollowUpCreateInput, EnquiryFollowUpUncheckedCreateInput>
  }

  /**
   * EnquiryFollowUp createMany
   */
  export type EnquiryFollowUpCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many EnquiryFollowUps.
     */
    data: EnquiryFollowUpCreateManyInput | EnquiryFollowUpCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * EnquiryFollowUp createManyAndReturn
   */
  export type EnquiryFollowUpCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the EnquiryFollowUp
     */
    select?: EnquiryFollowUpSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * The data used to create many EnquiryFollowUps.
     */
    data: EnquiryFollowUpCreateManyInput | EnquiryFollowUpCreateManyInput[]
    skipDuplicates?: boolean
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: EnquiryFollowUpIncludeCreateManyAndReturn<ExtArgs> | null
  }

  /**
   * EnquiryFollowUp update
   */
  export type EnquiryFollowUpUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the EnquiryFollowUp
     */
    select?: EnquiryFollowUpSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: EnquiryFollowUpInclude<ExtArgs> | null
    /**
     * The data needed to update a EnquiryFollowUp.
     */
    data: XOR<EnquiryFollowUpUpdateInput, EnquiryFollowUpUncheckedUpdateInput>
    /**
     * Choose, which EnquiryFollowUp to update.
     */
    where: EnquiryFollowUpWhereUniqueInput
  }

  /**
   * EnquiryFollowUp updateMany
   */
  export type EnquiryFollowUpUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update EnquiryFollowUps.
     */
    data: XOR<EnquiryFollowUpUpdateManyMutationInput, EnquiryFollowUpUncheckedUpdateManyInput>
    /**
     * Filter which EnquiryFollowUps to update
     */
    where?: EnquiryFollowUpWhereInput
  }

  /**
   * EnquiryFollowUp upsert
   */
  export type EnquiryFollowUpUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the EnquiryFollowUp
     */
    select?: EnquiryFollowUpSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: EnquiryFollowUpInclude<ExtArgs> | null
    /**
     * The filter to search for the EnquiryFollowUp to update in case it exists.
     */
    where: EnquiryFollowUpWhereUniqueInput
    /**
     * In case the EnquiryFollowUp found by the `where` argument doesn't exist, create a new EnquiryFollowUp with this data.
     */
    create: XOR<EnquiryFollowUpCreateInput, EnquiryFollowUpUncheckedCreateInput>
    /**
     * In case the EnquiryFollowUp was found with the provided `where` argument, update it with this data.
     */
    update: XOR<EnquiryFollowUpUpdateInput, EnquiryFollowUpUncheckedUpdateInput>
  }

  /**
   * EnquiryFollowUp delete
   */
  export type EnquiryFollowUpDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the EnquiryFollowUp
     */
    select?: EnquiryFollowUpSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: EnquiryFollowUpInclude<ExtArgs> | null
    /**
     * Filter which EnquiryFollowUp to delete.
     */
    where: EnquiryFollowUpWhereUniqueInput
  }

  /**
   * EnquiryFollowUp deleteMany
   */
  export type EnquiryFollowUpDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which EnquiryFollowUps to delete
     */
    where?: EnquiryFollowUpWhereInput
  }

  /**
   * EnquiryFollowUp without action
   */
  export type EnquiryFollowUpDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the EnquiryFollowUp
     */
    select?: EnquiryFollowUpSelect<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: EnquiryFollowUpInclude<ExtArgs> | null
  }


  /**
   * Enums
   */

  export const TransactionIsolationLevel: {
    ReadUncommitted: 'ReadUncommitted',
    ReadCommitted: 'ReadCommitted',
    RepeatableRead: 'RepeatableRead',
    Serializable: 'Serializable'
  };

  export type TransactionIsolationLevel = (typeof TransactionIsolationLevel)[keyof typeof TransactionIsolationLevel]


  export const CourseEnquiryScalarFieldEnum: {
    id: 'id',
    referenceCode: 'referenceCode',
    studentName: 'studentName',
    parentName: 'parentName',
    phone: 'phone',
    email: 'email',
    country: 'country',
    city: 'city',
    classLevel: 'classLevel',
    stream: 'stream',
    board: 'board',
    preferredPlan: 'preferredPlan',
    schoolName: 'schoolName',
    preferredCallTime: 'preferredCallTime',
    status: 'status',
    assignedCounsellor: 'assignedCounsellor',
    notes: 'notes',
    utmSource: 'utmSource',
    utmMedium: 'utmMedium',
    utmCampaign: 'utmCampaign',
    referrer: 'referrer',
    createdAt: 'createdAt',
    updatedAt: 'updatedAt'
  };

  export type CourseEnquiryScalarFieldEnum = (typeof CourseEnquiryScalarFieldEnum)[keyof typeof CourseEnquiryScalarFieldEnum]


  export const EnquiryFollowUpScalarFieldEnum: {
    id: 'id',
    enquiryId: 'enquiryId',
    counsellorName: 'counsellorName',
    channel: 'channel',
    outcome: 'outcome',
    remarks: 'remarks',
    nextFollowUpAt: 'nextFollowUpAt',
    createdAt: 'createdAt'
  };

  export type EnquiryFollowUpScalarFieldEnum = (typeof EnquiryFollowUpScalarFieldEnum)[keyof typeof EnquiryFollowUpScalarFieldEnum]


  export const SortOrder: {
    asc: 'asc',
    desc: 'desc'
  };

  export type SortOrder = (typeof SortOrder)[keyof typeof SortOrder]


  export const QueryMode: {
    default: 'default',
    insensitive: 'insensitive'
  };

  export type QueryMode = (typeof QueryMode)[keyof typeof QueryMode]


  export const NullsOrder: {
    first: 'first',
    last: 'last'
  };

  export type NullsOrder = (typeof NullsOrder)[keyof typeof NullsOrder]


  /**
   * Field references 
   */


  /**
   * Reference to a field of type 'String'
   */
  export type StringFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'String'>
    


  /**
   * Reference to a field of type 'String[]'
   */
  export type ListStringFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'String[]'>
    


  /**
   * Reference to a field of type 'DateTime'
   */
  export type DateTimeFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'DateTime'>
    


  /**
   * Reference to a field of type 'DateTime[]'
   */
  export type ListDateTimeFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'DateTime[]'>
    


  /**
   * Reference to a field of type 'Int'
   */
  export type IntFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'Int'>
    


  /**
   * Reference to a field of type 'Int[]'
   */
  export type ListIntFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'Int[]'>
    
  /**
   * Deep Input Types
   */


  export type CourseEnquiryWhereInput = {
    AND?: CourseEnquiryWhereInput | CourseEnquiryWhereInput[]
    OR?: CourseEnquiryWhereInput[]
    NOT?: CourseEnquiryWhereInput | CourseEnquiryWhereInput[]
    id?: StringFilter<"CourseEnquiry"> | string
    referenceCode?: StringFilter<"CourseEnquiry"> | string
    studentName?: StringFilter<"CourseEnquiry"> | string
    parentName?: StringFilter<"CourseEnquiry"> | string
    phone?: StringFilter<"CourseEnquiry"> | string
    email?: StringNullableFilter<"CourseEnquiry"> | string | null
    country?: StringFilter<"CourseEnquiry"> | string
    city?: StringNullableFilter<"CourseEnquiry"> | string | null
    classLevel?: StringFilter<"CourseEnquiry"> | string
    stream?: StringFilter<"CourseEnquiry"> | string
    board?: StringFilter<"CourseEnquiry"> | string
    preferredPlan?: StringFilter<"CourseEnquiry"> | string
    schoolName?: StringNullableFilter<"CourseEnquiry"> | string | null
    preferredCallTime?: StringNullableFilter<"CourseEnquiry"> | string | null
    status?: StringFilter<"CourseEnquiry"> | string
    assignedCounsellor?: StringNullableFilter<"CourseEnquiry"> | string | null
    notes?: StringNullableFilter<"CourseEnquiry"> | string | null
    utmSource?: StringNullableFilter<"CourseEnquiry"> | string | null
    utmMedium?: StringNullableFilter<"CourseEnquiry"> | string | null
    utmCampaign?: StringNullableFilter<"CourseEnquiry"> | string | null
    referrer?: StringNullableFilter<"CourseEnquiry"> | string | null
    createdAt?: DateTimeFilter<"CourseEnquiry"> | Date | string
    updatedAt?: DateTimeFilter<"CourseEnquiry"> | Date | string
    followUps?: EnquiryFollowUpListRelationFilter
  }

  export type CourseEnquiryOrderByWithRelationInput = {
    id?: SortOrder
    referenceCode?: SortOrder
    studentName?: SortOrder
    parentName?: SortOrder
    phone?: SortOrder
    email?: SortOrderInput | SortOrder
    country?: SortOrder
    city?: SortOrderInput | SortOrder
    classLevel?: SortOrder
    stream?: SortOrder
    board?: SortOrder
    preferredPlan?: SortOrder
    schoolName?: SortOrderInput | SortOrder
    preferredCallTime?: SortOrderInput | SortOrder
    status?: SortOrder
    assignedCounsellor?: SortOrderInput | SortOrder
    notes?: SortOrderInput | SortOrder
    utmSource?: SortOrderInput | SortOrder
    utmMedium?: SortOrderInput | SortOrder
    utmCampaign?: SortOrderInput | SortOrder
    referrer?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    followUps?: EnquiryFollowUpOrderByRelationAggregateInput
  }

  export type CourseEnquiryWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    referenceCode?: string
    AND?: CourseEnquiryWhereInput | CourseEnquiryWhereInput[]
    OR?: CourseEnquiryWhereInput[]
    NOT?: CourseEnquiryWhereInput | CourseEnquiryWhereInput[]
    studentName?: StringFilter<"CourseEnquiry"> | string
    parentName?: StringFilter<"CourseEnquiry"> | string
    phone?: StringFilter<"CourseEnquiry"> | string
    email?: StringNullableFilter<"CourseEnquiry"> | string | null
    country?: StringFilter<"CourseEnquiry"> | string
    city?: StringNullableFilter<"CourseEnquiry"> | string | null
    classLevel?: StringFilter<"CourseEnquiry"> | string
    stream?: StringFilter<"CourseEnquiry"> | string
    board?: StringFilter<"CourseEnquiry"> | string
    preferredPlan?: StringFilter<"CourseEnquiry"> | string
    schoolName?: StringNullableFilter<"CourseEnquiry"> | string | null
    preferredCallTime?: StringNullableFilter<"CourseEnquiry"> | string | null
    status?: StringFilter<"CourseEnquiry"> | string
    assignedCounsellor?: StringNullableFilter<"CourseEnquiry"> | string | null
    notes?: StringNullableFilter<"CourseEnquiry"> | string | null
    utmSource?: StringNullableFilter<"CourseEnquiry"> | string | null
    utmMedium?: StringNullableFilter<"CourseEnquiry"> | string | null
    utmCampaign?: StringNullableFilter<"CourseEnquiry"> | string | null
    referrer?: StringNullableFilter<"CourseEnquiry"> | string | null
    createdAt?: DateTimeFilter<"CourseEnquiry"> | Date | string
    updatedAt?: DateTimeFilter<"CourseEnquiry"> | Date | string
    followUps?: EnquiryFollowUpListRelationFilter
  }, "id" | "referenceCode">

  export type CourseEnquiryOrderByWithAggregationInput = {
    id?: SortOrder
    referenceCode?: SortOrder
    studentName?: SortOrder
    parentName?: SortOrder
    phone?: SortOrder
    email?: SortOrderInput | SortOrder
    country?: SortOrder
    city?: SortOrderInput | SortOrder
    classLevel?: SortOrder
    stream?: SortOrder
    board?: SortOrder
    preferredPlan?: SortOrder
    schoolName?: SortOrderInput | SortOrder
    preferredCallTime?: SortOrderInput | SortOrder
    status?: SortOrder
    assignedCounsellor?: SortOrderInput | SortOrder
    notes?: SortOrderInput | SortOrder
    utmSource?: SortOrderInput | SortOrder
    utmMedium?: SortOrderInput | SortOrder
    utmCampaign?: SortOrderInput | SortOrder
    referrer?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    _count?: CourseEnquiryCountOrderByAggregateInput
    _max?: CourseEnquiryMaxOrderByAggregateInput
    _min?: CourseEnquiryMinOrderByAggregateInput
  }

  export type CourseEnquiryScalarWhereWithAggregatesInput = {
    AND?: CourseEnquiryScalarWhereWithAggregatesInput | CourseEnquiryScalarWhereWithAggregatesInput[]
    OR?: CourseEnquiryScalarWhereWithAggregatesInput[]
    NOT?: CourseEnquiryScalarWhereWithAggregatesInput | CourseEnquiryScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"CourseEnquiry"> | string
    referenceCode?: StringWithAggregatesFilter<"CourseEnquiry"> | string
    studentName?: StringWithAggregatesFilter<"CourseEnquiry"> | string
    parentName?: StringWithAggregatesFilter<"CourseEnquiry"> | string
    phone?: StringWithAggregatesFilter<"CourseEnquiry"> | string
    email?: StringNullableWithAggregatesFilter<"CourseEnquiry"> | string | null
    country?: StringWithAggregatesFilter<"CourseEnquiry"> | string
    city?: StringNullableWithAggregatesFilter<"CourseEnquiry"> | string | null
    classLevel?: StringWithAggregatesFilter<"CourseEnquiry"> | string
    stream?: StringWithAggregatesFilter<"CourseEnquiry"> | string
    board?: StringWithAggregatesFilter<"CourseEnquiry"> | string
    preferredPlan?: StringWithAggregatesFilter<"CourseEnquiry"> | string
    schoolName?: StringNullableWithAggregatesFilter<"CourseEnquiry"> | string | null
    preferredCallTime?: StringNullableWithAggregatesFilter<"CourseEnquiry"> | string | null
    status?: StringWithAggregatesFilter<"CourseEnquiry"> | string
    assignedCounsellor?: StringNullableWithAggregatesFilter<"CourseEnquiry"> | string | null
    notes?: StringNullableWithAggregatesFilter<"CourseEnquiry"> | string | null
    utmSource?: StringNullableWithAggregatesFilter<"CourseEnquiry"> | string | null
    utmMedium?: StringNullableWithAggregatesFilter<"CourseEnquiry"> | string | null
    utmCampaign?: StringNullableWithAggregatesFilter<"CourseEnquiry"> | string | null
    referrer?: StringNullableWithAggregatesFilter<"CourseEnquiry"> | string | null
    createdAt?: DateTimeWithAggregatesFilter<"CourseEnquiry"> | Date | string
    updatedAt?: DateTimeWithAggregatesFilter<"CourseEnquiry"> | Date | string
  }

  export type EnquiryFollowUpWhereInput = {
    AND?: EnquiryFollowUpWhereInput | EnquiryFollowUpWhereInput[]
    OR?: EnquiryFollowUpWhereInput[]
    NOT?: EnquiryFollowUpWhereInput | EnquiryFollowUpWhereInput[]
    id?: StringFilter<"EnquiryFollowUp"> | string
    enquiryId?: StringFilter<"EnquiryFollowUp"> | string
    counsellorName?: StringFilter<"EnquiryFollowUp"> | string
    channel?: StringFilter<"EnquiryFollowUp"> | string
    outcome?: StringFilter<"EnquiryFollowUp"> | string
    remarks?: StringNullableFilter<"EnquiryFollowUp"> | string | null
    nextFollowUpAt?: DateTimeNullableFilter<"EnquiryFollowUp"> | Date | string | null
    createdAt?: DateTimeFilter<"EnquiryFollowUp"> | Date | string
    enquiry?: XOR<CourseEnquiryRelationFilter, CourseEnquiryWhereInput>
  }

  export type EnquiryFollowUpOrderByWithRelationInput = {
    id?: SortOrder
    enquiryId?: SortOrder
    counsellorName?: SortOrder
    channel?: SortOrder
    outcome?: SortOrder
    remarks?: SortOrderInput | SortOrder
    nextFollowUpAt?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    enquiry?: CourseEnquiryOrderByWithRelationInput
  }

  export type EnquiryFollowUpWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    AND?: EnquiryFollowUpWhereInput | EnquiryFollowUpWhereInput[]
    OR?: EnquiryFollowUpWhereInput[]
    NOT?: EnquiryFollowUpWhereInput | EnquiryFollowUpWhereInput[]
    enquiryId?: StringFilter<"EnquiryFollowUp"> | string
    counsellorName?: StringFilter<"EnquiryFollowUp"> | string
    channel?: StringFilter<"EnquiryFollowUp"> | string
    outcome?: StringFilter<"EnquiryFollowUp"> | string
    remarks?: StringNullableFilter<"EnquiryFollowUp"> | string | null
    nextFollowUpAt?: DateTimeNullableFilter<"EnquiryFollowUp"> | Date | string | null
    createdAt?: DateTimeFilter<"EnquiryFollowUp"> | Date | string
    enquiry?: XOR<CourseEnquiryRelationFilter, CourseEnquiryWhereInput>
  }, "id">

  export type EnquiryFollowUpOrderByWithAggregationInput = {
    id?: SortOrder
    enquiryId?: SortOrder
    counsellorName?: SortOrder
    channel?: SortOrder
    outcome?: SortOrder
    remarks?: SortOrderInput | SortOrder
    nextFollowUpAt?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    _count?: EnquiryFollowUpCountOrderByAggregateInput
    _max?: EnquiryFollowUpMaxOrderByAggregateInput
    _min?: EnquiryFollowUpMinOrderByAggregateInput
  }

  export type EnquiryFollowUpScalarWhereWithAggregatesInput = {
    AND?: EnquiryFollowUpScalarWhereWithAggregatesInput | EnquiryFollowUpScalarWhereWithAggregatesInput[]
    OR?: EnquiryFollowUpScalarWhereWithAggregatesInput[]
    NOT?: EnquiryFollowUpScalarWhereWithAggregatesInput | EnquiryFollowUpScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"EnquiryFollowUp"> | string
    enquiryId?: StringWithAggregatesFilter<"EnquiryFollowUp"> | string
    counsellorName?: StringWithAggregatesFilter<"EnquiryFollowUp"> | string
    channel?: StringWithAggregatesFilter<"EnquiryFollowUp"> | string
    outcome?: StringWithAggregatesFilter<"EnquiryFollowUp"> | string
    remarks?: StringNullableWithAggregatesFilter<"EnquiryFollowUp"> | string | null
    nextFollowUpAt?: DateTimeNullableWithAggregatesFilter<"EnquiryFollowUp"> | Date | string | null
    createdAt?: DateTimeWithAggregatesFilter<"EnquiryFollowUp"> | Date | string
  }

  export type CourseEnquiryCreateInput = {
    id?: string
    referenceCode: string
    studentName: string
    parentName: string
    phone: string
    email?: string | null
    country: string
    city?: string | null
    classLevel: string
    stream?: string
    board?: string
    preferredPlan?: string
    schoolName?: string | null
    preferredCallTime?: string | null
    status?: string
    assignedCounsellor?: string | null
    notes?: string | null
    utmSource?: string | null
    utmMedium?: string | null
    utmCampaign?: string | null
    referrer?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    followUps?: EnquiryFollowUpCreateNestedManyWithoutEnquiryInput
  }

  export type CourseEnquiryUncheckedCreateInput = {
    id?: string
    referenceCode: string
    studentName: string
    parentName: string
    phone: string
    email?: string | null
    country: string
    city?: string | null
    classLevel: string
    stream?: string
    board?: string
    preferredPlan?: string
    schoolName?: string | null
    preferredCallTime?: string | null
    status?: string
    assignedCounsellor?: string | null
    notes?: string | null
    utmSource?: string | null
    utmMedium?: string | null
    utmCampaign?: string | null
    referrer?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    followUps?: EnquiryFollowUpUncheckedCreateNestedManyWithoutEnquiryInput
  }

  export type CourseEnquiryUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    referenceCode?: StringFieldUpdateOperationsInput | string
    studentName?: StringFieldUpdateOperationsInput | string
    parentName?: StringFieldUpdateOperationsInput | string
    phone?: StringFieldUpdateOperationsInput | string
    email?: NullableStringFieldUpdateOperationsInput | string | null
    country?: StringFieldUpdateOperationsInput | string
    city?: NullableStringFieldUpdateOperationsInput | string | null
    classLevel?: StringFieldUpdateOperationsInput | string
    stream?: StringFieldUpdateOperationsInput | string
    board?: StringFieldUpdateOperationsInput | string
    preferredPlan?: StringFieldUpdateOperationsInput | string
    schoolName?: NullableStringFieldUpdateOperationsInput | string | null
    preferredCallTime?: NullableStringFieldUpdateOperationsInput | string | null
    status?: StringFieldUpdateOperationsInput | string
    assignedCounsellor?: NullableStringFieldUpdateOperationsInput | string | null
    notes?: NullableStringFieldUpdateOperationsInput | string | null
    utmSource?: NullableStringFieldUpdateOperationsInput | string | null
    utmMedium?: NullableStringFieldUpdateOperationsInput | string | null
    utmCampaign?: NullableStringFieldUpdateOperationsInput | string | null
    referrer?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    followUps?: EnquiryFollowUpUpdateManyWithoutEnquiryNestedInput
  }

  export type CourseEnquiryUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    referenceCode?: StringFieldUpdateOperationsInput | string
    studentName?: StringFieldUpdateOperationsInput | string
    parentName?: StringFieldUpdateOperationsInput | string
    phone?: StringFieldUpdateOperationsInput | string
    email?: NullableStringFieldUpdateOperationsInput | string | null
    country?: StringFieldUpdateOperationsInput | string
    city?: NullableStringFieldUpdateOperationsInput | string | null
    classLevel?: StringFieldUpdateOperationsInput | string
    stream?: StringFieldUpdateOperationsInput | string
    board?: StringFieldUpdateOperationsInput | string
    preferredPlan?: StringFieldUpdateOperationsInput | string
    schoolName?: NullableStringFieldUpdateOperationsInput | string | null
    preferredCallTime?: NullableStringFieldUpdateOperationsInput | string | null
    status?: StringFieldUpdateOperationsInput | string
    assignedCounsellor?: NullableStringFieldUpdateOperationsInput | string | null
    notes?: NullableStringFieldUpdateOperationsInput | string | null
    utmSource?: NullableStringFieldUpdateOperationsInput | string | null
    utmMedium?: NullableStringFieldUpdateOperationsInput | string | null
    utmCampaign?: NullableStringFieldUpdateOperationsInput | string | null
    referrer?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    followUps?: EnquiryFollowUpUncheckedUpdateManyWithoutEnquiryNestedInput
  }

  export type CourseEnquiryCreateManyInput = {
    id?: string
    referenceCode: string
    studentName: string
    parentName: string
    phone: string
    email?: string | null
    country: string
    city?: string | null
    classLevel: string
    stream?: string
    board?: string
    preferredPlan?: string
    schoolName?: string | null
    preferredCallTime?: string | null
    status?: string
    assignedCounsellor?: string | null
    notes?: string | null
    utmSource?: string | null
    utmMedium?: string | null
    utmCampaign?: string | null
    referrer?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type CourseEnquiryUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    referenceCode?: StringFieldUpdateOperationsInput | string
    studentName?: StringFieldUpdateOperationsInput | string
    parentName?: StringFieldUpdateOperationsInput | string
    phone?: StringFieldUpdateOperationsInput | string
    email?: NullableStringFieldUpdateOperationsInput | string | null
    country?: StringFieldUpdateOperationsInput | string
    city?: NullableStringFieldUpdateOperationsInput | string | null
    classLevel?: StringFieldUpdateOperationsInput | string
    stream?: StringFieldUpdateOperationsInput | string
    board?: StringFieldUpdateOperationsInput | string
    preferredPlan?: StringFieldUpdateOperationsInput | string
    schoolName?: NullableStringFieldUpdateOperationsInput | string | null
    preferredCallTime?: NullableStringFieldUpdateOperationsInput | string | null
    status?: StringFieldUpdateOperationsInput | string
    assignedCounsellor?: NullableStringFieldUpdateOperationsInput | string | null
    notes?: NullableStringFieldUpdateOperationsInput | string | null
    utmSource?: NullableStringFieldUpdateOperationsInput | string | null
    utmMedium?: NullableStringFieldUpdateOperationsInput | string | null
    utmCampaign?: NullableStringFieldUpdateOperationsInput | string | null
    referrer?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type CourseEnquiryUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    referenceCode?: StringFieldUpdateOperationsInput | string
    studentName?: StringFieldUpdateOperationsInput | string
    parentName?: StringFieldUpdateOperationsInput | string
    phone?: StringFieldUpdateOperationsInput | string
    email?: NullableStringFieldUpdateOperationsInput | string | null
    country?: StringFieldUpdateOperationsInput | string
    city?: NullableStringFieldUpdateOperationsInput | string | null
    classLevel?: StringFieldUpdateOperationsInput | string
    stream?: StringFieldUpdateOperationsInput | string
    board?: StringFieldUpdateOperationsInput | string
    preferredPlan?: StringFieldUpdateOperationsInput | string
    schoolName?: NullableStringFieldUpdateOperationsInput | string | null
    preferredCallTime?: NullableStringFieldUpdateOperationsInput | string | null
    status?: StringFieldUpdateOperationsInput | string
    assignedCounsellor?: NullableStringFieldUpdateOperationsInput | string | null
    notes?: NullableStringFieldUpdateOperationsInput | string | null
    utmSource?: NullableStringFieldUpdateOperationsInput | string | null
    utmMedium?: NullableStringFieldUpdateOperationsInput | string | null
    utmCampaign?: NullableStringFieldUpdateOperationsInput | string | null
    referrer?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type EnquiryFollowUpCreateInput = {
    id?: string
    counsellorName: string
    channel?: string
    outcome: string
    remarks?: string | null
    nextFollowUpAt?: Date | string | null
    createdAt?: Date | string
    enquiry: CourseEnquiryCreateNestedOneWithoutFollowUpsInput
  }

  export type EnquiryFollowUpUncheckedCreateInput = {
    id?: string
    enquiryId: string
    counsellorName: string
    channel?: string
    outcome: string
    remarks?: string | null
    nextFollowUpAt?: Date | string | null
    createdAt?: Date | string
  }

  export type EnquiryFollowUpUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    counsellorName?: StringFieldUpdateOperationsInput | string
    channel?: StringFieldUpdateOperationsInput | string
    outcome?: StringFieldUpdateOperationsInput | string
    remarks?: NullableStringFieldUpdateOperationsInput | string | null
    nextFollowUpAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    enquiry?: CourseEnquiryUpdateOneRequiredWithoutFollowUpsNestedInput
  }

  export type EnquiryFollowUpUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    enquiryId?: StringFieldUpdateOperationsInput | string
    counsellorName?: StringFieldUpdateOperationsInput | string
    channel?: StringFieldUpdateOperationsInput | string
    outcome?: StringFieldUpdateOperationsInput | string
    remarks?: NullableStringFieldUpdateOperationsInput | string | null
    nextFollowUpAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type EnquiryFollowUpCreateManyInput = {
    id?: string
    enquiryId: string
    counsellorName: string
    channel?: string
    outcome: string
    remarks?: string | null
    nextFollowUpAt?: Date | string | null
    createdAt?: Date | string
  }

  export type EnquiryFollowUpUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    counsellorName?: StringFieldUpdateOperationsInput | string
    channel?: StringFieldUpdateOperationsInput | string
    outcome?: StringFieldUpdateOperationsInput | string
    remarks?: NullableStringFieldUpdateOperationsInput | string | null
    nextFollowUpAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type EnquiryFollowUpUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    enquiryId?: StringFieldUpdateOperationsInput | string
    counsellorName?: StringFieldUpdateOperationsInput | string
    channel?: StringFieldUpdateOperationsInput | string
    outcome?: StringFieldUpdateOperationsInput | string
    remarks?: NullableStringFieldUpdateOperationsInput | string | null
    nextFollowUpAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type StringFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel>
    in?: string[] | ListStringFieldRefInput<$PrismaModel>
    notIn?: string[] | ListStringFieldRefInput<$PrismaModel>
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    mode?: QueryMode
    not?: NestedStringFilter<$PrismaModel> | string
  }

  export type StringNullableFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel> | null
    in?: string[] | ListStringFieldRefInput<$PrismaModel> | null
    notIn?: string[] | ListStringFieldRefInput<$PrismaModel> | null
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    mode?: QueryMode
    not?: NestedStringNullableFilter<$PrismaModel> | string | null
  }

  export type DateTimeFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    in?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel>
    notIn?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel>
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeFilter<$PrismaModel> | Date | string
  }

  export type EnquiryFollowUpListRelationFilter = {
    every?: EnquiryFollowUpWhereInput
    some?: EnquiryFollowUpWhereInput
    none?: EnquiryFollowUpWhereInput
  }

  export type SortOrderInput = {
    sort: SortOrder
    nulls?: NullsOrder
  }

  export type EnquiryFollowUpOrderByRelationAggregateInput = {
    _count?: SortOrder
  }

  export type CourseEnquiryCountOrderByAggregateInput = {
    id?: SortOrder
    referenceCode?: SortOrder
    studentName?: SortOrder
    parentName?: SortOrder
    phone?: SortOrder
    email?: SortOrder
    country?: SortOrder
    city?: SortOrder
    classLevel?: SortOrder
    stream?: SortOrder
    board?: SortOrder
    preferredPlan?: SortOrder
    schoolName?: SortOrder
    preferredCallTime?: SortOrder
    status?: SortOrder
    assignedCounsellor?: SortOrder
    notes?: SortOrder
    utmSource?: SortOrder
    utmMedium?: SortOrder
    utmCampaign?: SortOrder
    referrer?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type CourseEnquiryMaxOrderByAggregateInput = {
    id?: SortOrder
    referenceCode?: SortOrder
    studentName?: SortOrder
    parentName?: SortOrder
    phone?: SortOrder
    email?: SortOrder
    country?: SortOrder
    city?: SortOrder
    classLevel?: SortOrder
    stream?: SortOrder
    board?: SortOrder
    preferredPlan?: SortOrder
    schoolName?: SortOrder
    preferredCallTime?: SortOrder
    status?: SortOrder
    assignedCounsellor?: SortOrder
    notes?: SortOrder
    utmSource?: SortOrder
    utmMedium?: SortOrder
    utmCampaign?: SortOrder
    referrer?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type CourseEnquiryMinOrderByAggregateInput = {
    id?: SortOrder
    referenceCode?: SortOrder
    studentName?: SortOrder
    parentName?: SortOrder
    phone?: SortOrder
    email?: SortOrder
    country?: SortOrder
    city?: SortOrder
    classLevel?: SortOrder
    stream?: SortOrder
    board?: SortOrder
    preferredPlan?: SortOrder
    schoolName?: SortOrder
    preferredCallTime?: SortOrder
    status?: SortOrder
    assignedCounsellor?: SortOrder
    notes?: SortOrder
    utmSource?: SortOrder
    utmMedium?: SortOrder
    utmCampaign?: SortOrder
    referrer?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type StringWithAggregatesFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel>
    in?: string[] | ListStringFieldRefInput<$PrismaModel>
    notIn?: string[] | ListStringFieldRefInput<$PrismaModel>
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    mode?: QueryMode
    not?: NestedStringWithAggregatesFilter<$PrismaModel> | string
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedStringFilter<$PrismaModel>
    _max?: NestedStringFilter<$PrismaModel>
  }

  export type StringNullableWithAggregatesFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel> | null
    in?: string[] | ListStringFieldRefInput<$PrismaModel> | null
    notIn?: string[] | ListStringFieldRefInput<$PrismaModel> | null
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    mode?: QueryMode
    not?: NestedStringNullableWithAggregatesFilter<$PrismaModel> | string | null
    _count?: NestedIntNullableFilter<$PrismaModel>
    _min?: NestedStringNullableFilter<$PrismaModel>
    _max?: NestedStringNullableFilter<$PrismaModel>
  }

  export type DateTimeWithAggregatesFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    in?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel>
    notIn?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel>
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeWithAggregatesFilter<$PrismaModel> | Date | string
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedDateTimeFilter<$PrismaModel>
    _max?: NestedDateTimeFilter<$PrismaModel>
  }

  export type DateTimeNullableFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel> | null
    in?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel> | null
    notIn?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel> | null
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeNullableFilter<$PrismaModel> | Date | string | null
  }

  export type CourseEnquiryRelationFilter = {
    is?: CourseEnquiryWhereInput
    isNot?: CourseEnquiryWhereInput
  }

  export type EnquiryFollowUpCountOrderByAggregateInput = {
    id?: SortOrder
    enquiryId?: SortOrder
    counsellorName?: SortOrder
    channel?: SortOrder
    outcome?: SortOrder
    remarks?: SortOrder
    nextFollowUpAt?: SortOrder
    createdAt?: SortOrder
  }

  export type EnquiryFollowUpMaxOrderByAggregateInput = {
    id?: SortOrder
    enquiryId?: SortOrder
    counsellorName?: SortOrder
    channel?: SortOrder
    outcome?: SortOrder
    remarks?: SortOrder
    nextFollowUpAt?: SortOrder
    createdAt?: SortOrder
  }

  export type EnquiryFollowUpMinOrderByAggregateInput = {
    id?: SortOrder
    enquiryId?: SortOrder
    counsellorName?: SortOrder
    channel?: SortOrder
    outcome?: SortOrder
    remarks?: SortOrder
    nextFollowUpAt?: SortOrder
    createdAt?: SortOrder
  }

  export type DateTimeNullableWithAggregatesFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel> | null
    in?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel> | null
    notIn?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel> | null
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeNullableWithAggregatesFilter<$PrismaModel> | Date | string | null
    _count?: NestedIntNullableFilter<$PrismaModel>
    _min?: NestedDateTimeNullableFilter<$PrismaModel>
    _max?: NestedDateTimeNullableFilter<$PrismaModel>
  }

  export type EnquiryFollowUpCreateNestedManyWithoutEnquiryInput = {
    create?: XOR<EnquiryFollowUpCreateWithoutEnquiryInput, EnquiryFollowUpUncheckedCreateWithoutEnquiryInput> | EnquiryFollowUpCreateWithoutEnquiryInput[] | EnquiryFollowUpUncheckedCreateWithoutEnquiryInput[]
    connectOrCreate?: EnquiryFollowUpCreateOrConnectWithoutEnquiryInput | EnquiryFollowUpCreateOrConnectWithoutEnquiryInput[]
    createMany?: EnquiryFollowUpCreateManyEnquiryInputEnvelope
    connect?: EnquiryFollowUpWhereUniqueInput | EnquiryFollowUpWhereUniqueInput[]
  }

  export type EnquiryFollowUpUncheckedCreateNestedManyWithoutEnquiryInput = {
    create?: XOR<EnquiryFollowUpCreateWithoutEnquiryInput, EnquiryFollowUpUncheckedCreateWithoutEnquiryInput> | EnquiryFollowUpCreateWithoutEnquiryInput[] | EnquiryFollowUpUncheckedCreateWithoutEnquiryInput[]
    connectOrCreate?: EnquiryFollowUpCreateOrConnectWithoutEnquiryInput | EnquiryFollowUpCreateOrConnectWithoutEnquiryInput[]
    createMany?: EnquiryFollowUpCreateManyEnquiryInputEnvelope
    connect?: EnquiryFollowUpWhereUniqueInput | EnquiryFollowUpWhereUniqueInput[]
  }

  export type StringFieldUpdateOperationsInput = {
    set?: string
  }

  export type NullableStringFieldUpdateOperationsInput = {
    set?: string | null
  }

  export type DateTimeFieldUpdateOperationsInput = {
    set?: Date | string
  }

  export type EnquiryFollowUpUpdateManyWithoutEnquiryNestedInput = {
    create?: XOR<EnquiryFollowUpCreateWithoutEnquiryInput, EnquiryFollowUpUncheckedCreateWithoutEnquiryInput> | EnquiryFollowUpCreateWithoutEnquiryInput[] | EnquiryFollowUpUncheckedCreateWithoutEnquiryInput[]
    connectOrCreate?: EnquiryFollowUpCreateOrConnectWithoutEnquiryInput | EnquiryFollowUpCreateOrConnectWithoutEnquiryInput[]
    upsert?: EnquiryFollowUpUpsertWithWhereUniqueWithoutEnquiryInput | EnquiryFollowUpUpsertWithWhereUniqueWithoutEnquiryInput[]
    createMany?: EnquiryFollowUpCreateManyEnquiryInputEnvelope
    set?: EnquiryFollowUpWhereUniqueInput | EnquiryFollowUpWhereUniqueInput[]
    disconnect?: EnquiryFollowUpWhereUniqueInput | EnquiryFollowUpWhereUniqueInput[]
    delete?: EnquiryFollowUpWhereUniqueInput | EnquiryFollowUpWhereUniqueInput[]
    connect?: EnquiryFollowUpWhereUniqueInput | EnquiryFollowUpWhereUniqueInput[]
    update?: EnquiryFollowUpUpdateWithWhereUniqueWithoutEnquiryInput | EnquiryFollowUpUpdateWithWhereUniqueWithoutEnquiryInput[]
    updateMany?: EnquiryFollowUpUpdateManyWithWhereWithoutEnquiryInput | EnquiryFollowUpUpdateManyWithWhereWithoutEnquiryInput[]
    deleteMany?: EnquiryFollowUpScalarWhereInput | EnquiryFollowUpScalarWhereInput[]
  }

  export type EnquiryFollowUpUncheckedUpdateManyWithoutEnquiryNestedInput = {
    create?: XOR<EnquiryFollowUpCreateWithoutEnquiryInput, EnquiryFollowUpUncheckedCreateWithoutEnquiryInput> | EnquiryFollowUpCreateWithoutEnquiryInput[] | EnquiryFollowUpUncheckedCreateWithoutEnquiryInput[]
    connectOrCreate?: EnquiryFollowUpCreateOrConnectWithoutEnquiryInput | EnquiryFollowUpCreateOrConnectWithoutEnquiryInput[]
    upsert?: EnquiryFollowUpUpsertWithWhereUniqueWithoutEnquiryInput | EnquiryFollowUpUpsertWithWhereUniqueWithoutEnquiryInput[]
    createMany?: EnquiryFollowUpCreateManyEnquiryInputEnvelope
    set?: EnquiryFollowUpWhereUniqueInput | EnquiryFollowUpWhereUniqueInput[]
    disconnect?: EnquiryFollowUpWhereUniqueInput | EnquiryFollowUpWhereUniqueInput[]
    delete?: EnquiryFollowUpWhereUniqueInput | EnquiryFollowUpWhereUniqueInput[]
    connect?: EnquiryFollowUpWhereUniqueInput | EnquiryFollowUpWhereUniqueInput[]
    update?: EnquiryFollowUpUpdateWithWhereUniqueWithoutEnquiryInput | EnquiryFollowUpUpdateWithWhereUniqueWithoutEnquiryInput[]
    updateMany?: EnquiryFollowUpUpdateManyWithWhereWithoutEnquiryInput | EnquiryFollowUpUpdateManyWithWhereWithoutEnquiryInput[]
    deleteMany?: EnquiryFollowUpScalarWhereInput | EnquiryFollowUpScalarWhereInput[]
  }

  export type CourseEnquiryCreateNestedOneWithoutFollowUpsInput = {
    create?: XOR<CourseEnquiryCreateWithoutFollowUpsInput, CourseEnquiryUncheckedCreateWithoutFollowUpsInput>
    connectOrCreate?: CourseEnquiryCreateOrConnectWithoutFollowUpsInput
    connect?: CourseEnquiryWhereUniqueInput
  }

  export type NullableDateTimeFieldUpdateOperationsInput = {
    set?: Date | string | null
  }

  export type CourseEnquiryUpdateOneRequiredWithoutFollowUpsNestedInput = {
    create?: XOR<CourseEnquiryCreateWithoutFollowUpsInput, CourseEnquiryUncheckedCreateWithoutFollowUpsInput>
    connectOrCreate?: CourseEnquiryCreateOrConnectWithoutFollowUpsInput
    upsert?: CourseEnquiryUpsertWithoutFollowUpsInput
    connect?: CourseEnquiryWhereUniqueInput
    update?: XOR<XOR<CourseEnquiryUpdateToOneWithWhereWithoutFollowUpsInput, CourseEnquiryUpdateWithoutFollowUpsInput>, CourseEnquiryUncheckedUpdateWithoutFollowUpsInput>
  }

  export type NestedStringFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel>
    in?: string[] | ListStringFieldRefInput<$PrismaModel>
    notIn?: string[] | ListStringFieldRefInput<$PrismaModel>
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    not?: NestedStringFilter<$PrismaModel> | string
  }

  export type NestedStringNullableFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel> | null
    in?: string[] | ListStringFieldRefInput<$PrismaModel> | null
    notIn?: string[] | ListStringFieldRefInput<$PrismaModel> | null
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    not?: NestedStringNullableFilter<$PrismaModel> | string | null
  }

  export type NestedDateTimeFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    in?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel>
    notIn?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel>
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeFilter<$PrismaModel> | Date | string
  }

  export type NestedStringWithAggregatesFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel>
    in?: string[] | ListStringFieldRefInput<$PrismaModel>
    notIn?: string[] | ListStringFieldRefInput<$PrismaModel>
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    not?: NestedStringWithAggregatesFilter<$PrismaModel> | string
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedStringFilter<$PrismaModel>
    _max?: NestedStringFilter<$PrismaModel>
  }

  export type NestedIntFilter<$PrismaModel = never> = {
    equals?: number | IntFieldRefInput<$PrismaModel>
    in?: number[] | ListIntFieldRefInput<$PrismaModel>
    notIn?: number[] | ListIntFieldRefInput<$PrismaModel>
    lt?: number | IntFieldRefInput<$PrismaModel>
    lte?: number | IntFieldRefInput<$PrismaModel>
    gt?: number | IntFieldRefInput<$PrismaModel>
    gte?: number | IntFieldRefInput<$PrismaModel>
    not?: NestedIntFilter<$PrismaModel> | number
  }

  export type NestedStringNullableWithAggregatesFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel> | null
    in?: string[] | ListStringFieldRefInput<$PrismaModel> | null
    notIn?: string[] | ListStringFieldRefInput<$PrismaModel> | null
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    not?: NestedStringNullableWithAggregatesFilter<$PrismaModel> | string | null
    _count?: NestedIntNullableFilter<$PrismaModel>
    _min?: NestedStringNullableFilter<$PrismaModel>
    _max?: NestedStringNullableFilter<$PrismaModel>
  }

  export type NestedIntNullableFilter<$PrismaModel = never> = {
    equals?: number | IntFieldRefInput<$PrismaModel> | null
    in?: number[] | ListIntFieldRefInput<$PrismaModel> | null
    notIn?: number[] | ListIntFieldRefInput<$PrismaModel> | null
    lt?: number | IntFieldRefInput<$PrismaModel>
    lte?: number | IntFieldRefInput<$PrismaModel>
    gt?: number | IntFieldRefInput<$PrismaModel>
    gte?: number | IntFieldRefInput<$PrismaModel>
    not?: NestedIntNullableFilter<$PrismaModel> | number | null
  }

  export type NestedDateTimeWithAggregatesFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    in?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel>
    notIn?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel>
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeWithAggregatesFilter<$PrismaModel> | Date | string
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedDateTimeFilter<$PrismaModel>
    _max?: NestedDateTimeFilter<$PrismaModel>
  }

  export type NestedDateTimeNullableFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel> | null
    in?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel> | null
    notIn?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel> | null
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeNullableFilter<$PrismaModel> | Date | string | null
  }

  export type NestedDateTimeNullableWithAggregatesFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel> | null
    in?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel> | null
    notIn?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel> | null
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeNullableWithAggregatesFilter<$PrismaModel> | Date | string | null
    _count?: NestedIntNullableFilter<$PrismaModel>
    _min?: NestedDateTimeNullableFilter<$PrismaModel>
    _max?: NestedDateTimeNullableFilter<$PrismaModel>
  }

  export type EnquiryFollowUpCreateWithoutEnquiryInput = {
    id?: string
    counsellorName: string
    channel?: string
    outcome: string
    remarks?: string | null
    nextFollowUpAt?: Date | string | null
    createdAt?: Date | string
  }

  export type EnquiryFollowUpUncheckedCreateWithoutEnquiryInput = {
    id?: string
    counsellorName: string
    channel?: string
    outcome: string
    remarks?: string | null
    nextFollowUpAt?: Date | string | null
    createdAt?: Date | string
  }

  export type EnquiryFollowUpCreateOrConnectWithoutEnquiryInput = {
    where: EnquiryFollowUpWhereUniqueInput
    create: XOR<EnquiryFollowUpCreateWithoutEnquiryInput, EnquiryFollowUpUncheckedCreateWithoutEnquiryInput>
  }

  export type EnquiryFollowUpCreateManyEnquiryInputEnvelope = {
    data: EnquiryFollowUpCreateManyEnquiryInput | EnquiryFollowUpCreateManyEnquiryInput[]
    skipDuplicates?: boolean
  }

  export type EnquiryFollowUpUpsertWithWhereUniqueWithoutEnquiryInput = {
    where: EnquiryFollowUpWhereUniqueInput
    update: XOR<EnquiryFollowUpUpdateWithoutEnquiryInput, EnquiryFollowUpUncheckedUpdateWithoutEnquiryInput>
    create: XOR<EnquiryFollowUpCreateWithoutEnquiryInput, EnquiryFollowUpUncheckedCreateWithoutEnquiryInput>
  }

  export type EnquiryFollowUpUpdateWithWhereUniqueWithoutEnquiryInput = {
    where: EnquiryFollowUpWhereUniqueInput
    data: XOR<EnquiryFollowUpUpdateWithoutEnquiryInput, EnquiryFollowUpUncheckedUpdateWithoutEnquiryInput>
  }

  export type EnquiryFollowUpUpdateManyWithWhereWithoutEnquiryInput = {
    where: EnquiryFollowUpScalarWhereInput
    data: XOR<EnquiryFollowUpUpdateManyMutationInput, EnquiryFollowUpUncheckedUpdateManyWithoutEnquiryInput>
  }

  export type EnquiryFollowUpScalarWhereInput = {
    AND?: EnquiryFollowUpScalarWhereInput | EnquiryFollowUpScalarWhereInput[]
    OR?: EnquiryFollowUpScalarWhereInput[]
    NOT?: EnquiryFollowUpScalarWhereInput | EnquiryFollowUpScalarWhereInput[]
    id?: StringFilter<"EnquiryFollowUp"> | string
    enquiryId?: StringFilter<"EnquiryFollowUp"> | string
    counsellorName?: StringFilter<"EnquiryFollowUp"> | string
    channel?: StringFilter<"EnquiryFollowUp"> | string
    outcome?: StringFilter<"EnquiryFollowUp"> | string
    remarks?: StringNullableFilter<"EnquiryFollowUp"> | string | null
    nextFollowUpAt?: DateTimeNullableFilter<"EnquiryFollowUp"> | Date | string | null
    createdAt?: DateTimeFilter<"EnquiryFollowUp"> | Date | string
  }

  export type CourseEnquiryCreateWithoutFollowUpsInput = {
    id?: string
    referenceCode: string
    studentName: string
    parentName: string
    phone: string
    email?: string | null
    country: string
    city?: string | null
    classLevel: string
    stream?: string
    board?: string
    preferredPlan?: string
    schoolName?: string | null
    preferredCallTime?: string | null
    status?: string
    assignedCounsellor?: string | null
    notes?: string | null
    utmSource?: string | null
    utmMedium?: string | null
    utmCampaign?: string | null
    referrer?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type CourseEnquiryUncheckedCreateWithoutFollowUpsInput = {
    id?: string
    referenceCode: string
    studentName: string
    parentName: string
    phone: string
    email?: string | null
    country: string
    city?: string | null
    classLevel: string
    stream?: string
    board?: string
    preferredPlan?: string
    schoolName?: string | null
    preferredCallTime?: string | null
    status?: string
    assignedCounsellor?: string | null
    notes?: string | null
    utmSource?: string | null
    utmMedium?: string | null
    utmCampaign?: string | null
    referrer?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type CourseEnquiryCreateOrConnectWithoutFollowUpsInput = {
    where: CourseEnquiryWhereUniqueInput
    create: XOR<CourseEnquiryCreateWithoutFollowUpsInput, CourseEnquiryUncheckedCreateWithoutFollowUpsInput>
  }

  export type CourseEnquiryUpsertWithoutFollowUpsInput = {
    update: XOR<CourseEnquiryUpdateWithoutFollowUpsInput, CourseEnquiryUncheckedUpdateWithoutFollowUpsInput>
    create: XOR<CourseEnquiryCreateWithoutFollowUpsInput, CourseEnquiryUncheckedCreateWithoutFollowUpsInput>
    where?: CourseEnquiryWhereInput
  }

  export type CourseEnquiryUpdateToOneWithWhereWithoutFollowUpsInput = {
    where?: CourseEnquiryWhereInput
    data: XOR<CourseEnquiryUpdateWithoutFollowUpsInput, CourseEnquiryUncheckedUpdateWithoutFollowUpsInput>
  }

  export type CourseEnquiryUpdateWithoutFollowUpsInput = {
    id?: StringFieldUpdateOperationsInput | string
    referenceCode?: StringFieldUpdateOperationsInput | string
    studentName?: StringFieldUpdateOperationsInput | string
    parentName?: StringFieldUpdateOperationsInput | string
    phone?: StringFieldUpdateOperationsInput | string
    email?: NullableStringFieldUpdateOperationsInput | string | null
    country?: StringFieldUpdateOperationsInput | string
    city?: NullableStringFieldUpdateOperationsInput | string | null
    classLevel?: StringFieldUpdateOperationsInput | string
    stream?: StringFieldUpdateOperationsInput | string
    board?: StringFieldUpdateOperationsInput | string
    preferredPlan?: StringFieldUpdateOperationsInput | string
    schoolName?: NullableStringFieldUpdateOperationsInput | string | null
    preferredCallTime?: NullableStringFieldUpdateOperationsInput | string | null
    status?: StringFieldUpdateOperationsInput | string
    assignedCounsellor?: NullableStringFieldUpdateOperationsInput | string | null
    notes?: NullableStringFieldUpdateOperationsInput | string | null
    utmSource?: NullableStringFieldUpdateOperationsInput | string | null
    utmMedium?: NullableStringFieldUpdateOperationsInput | string | null
    utmCampaign?: NullableStringFieldUpdateOperationsInput | string | null
    referrer?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type CourseEnquiryUncheckedUpdateWithoutFollowUpsInput = {
    id?: StringFieldUpdateOperationsInput | string
    referenceCode?: StringFieldUpdateOperationsInput | string
    studentName?: StringFieldUpdateOperationsInput | string
    parentName?: StringFieldUpdateOperationsInput | string
    phone?: StringFieldUpdateOperationsInput | string
    email?: NullableStringFieldUpdateOperationsInput | string | null
    country?: StringFieldUpdateOperationsInput | string
    city?: NullableStringFieldUpdateOperationsInput | string | null
    classLevel?: StringFieldUpdateOperationsInput | string
    stream?: StringFieldUpdateOperationsInput | string
    board?: StringFieldUpdateOperationsInput | string
    preferredPlan?: StringFieldUpdateOperationsInput | string
    schoolName?: NullableStringFieldUpdateOperationsInput | string | null
    preferredCallTime?: NullableStringFieldUpdateOperationsInput | string | null
    status?: StringFieldUpdateOperationsInput | string
    assignedCounsellor?: NullableStringFieldUpdateOperationsInput | string | null
    notes?: NullableStringFieldUpdateOperationsInput | string | null
    utmSource?: NullableStringFieldUpdateOperationsInput | string | null
    utmMedium?: NullableStringFieldUpdateOperationsInput | string | null
    utmCampaign?: NullableStringFieldUpdateOperationsInput | string | null
    referrer?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type EnquiryFollowUpCreateManyEnquiryInput = {
    id?: string
    counsellorName: string
    channel?: string
    outcome: string
    remarks?: string | null
    nextFollowUpAt?: Date | string | null
    createdAt?: Date | string
  }

  export type EnquiryFollowUpUpdateWithoutEnquiryInput = {
    id?: StringFieldUpdateOperationsInput | string
    counsellorName?: StringFieldUpdateOperationsInput | string
    channel?: StringFieldUpdateOperationsInput | string
    outcome?: StringFieldUpdateOperationsInput | string
    remarks?: NullableStringFieldUpdateOperationsInput | string | null
    nextFollowUpAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type EnquiryFollowUpUncheckedUpdateWithoutEnquiryInput = {
    id?: StringFieldUpdateOperationsInput | string
    counsellorName?: StringFieldUpdateOperationsInput | string
    channel?: StringFieldUpdateOperationsInput | string
    outcome?: StringFieldUpdateOperationsInput | string
    remarks?: NullableStringFieldUpdateOperationsInput | string | null
    nextFollowUpAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type EnquiryFollowUpUncheckedUpdateManyWithoutEnquiryInput = {
    id?: StringFieldUpdateOperationsInput | string
    counsellorName?: StringFieldUpdateOperationsInput | string
    channel?: StringFieldUpdateOperationsInput | string
    outcome?: StringFieldUpdateOperationsInput | string
    remarks?: NullableStringFieldUpdateOperationsInput | string | null
    nextFollowUpAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }



  /**
   * Aliases for legacy arg types
   */
    /**
     * @deprecated Use CourseEnquiryCountOutputTypeDefaultArgs instead
     */
    export type CourseEnquiryCountOutputTypeArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = CourseEnquiryCountOutputTypeDefaultArgs<ExtArgs>
    /**
     * @deprecated Use CourseEnquiryDefaultArgs instead
     */
    export type CourseEnquiryArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = CourseEnquiryDefaultArgs<ExtArgs>
    /**
     * @deprecated Use EnquiryFollowUpDefaultArgs instead
     */
    export type EnquiryFollowUpArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = EnquiryFollowUpDefaultArgs<ExtArgs>

  /**
   * Batch Payload for updateMany & deleteMany & createMany
   */

  export type BatchPayload = {
    count: number
  }

  /**
   * DMMF
   */
  export const dmmf: runtime.BaseDMMF
}