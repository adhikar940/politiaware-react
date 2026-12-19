import { ApolloLink, Observable, Operation, NextLink, FetchResult } from '@apollo/client';
import { Capacitor } from '@capacitor/core';
import { queryLocalGraphQL } from './sqliteService';

/**
 * Apollo SQLite Link:
 * When running on Native Android (Capacitor), intercepts GraphQL queries
 * and resolves them directly from the local SQLite database in < 5ms.
 * If running on Web or for unmapped operations, forwards to the next link (HTTP network).
 */
export class SQLiteApolloLink extends ApolloLink {
  request(operation: Operation, forward: NextLink): Observable<FetchResult> {
    if (!Capacitor.isNativePlatform()) {
      return forward(operation);
    }

    const opName = operation.operationName || '';
    const variables = operation.variables || {};

    return new Observable((observer) => {
      queryLocalGraphQL(opName, variables)
        .then((localResult) => {
          if (localResult && localResult.data) {
            // Successfully resolved locally from SQLite
            observer.next(localResult);
            observer.complete();
          } else {
            // Not handled locally, forward to HTTP network link
            forward(operation).subscribe({
              next: (val) => observer.next(val),
              error: (err) => observer.error(err),
              complete: () => observer.complete(),
            });
          }
        })
        .catch((err) => {
          console.warn('[SQLite Link] Local resolution failed, falling back to network:', err);
          forward(operation).subscribe({
            next: (val) => observer.next(val),
            error: (fwdErr) => observer.error(fwdErr),
            complete: () => observer.complete(),
          });
        });
    });
  }
}
