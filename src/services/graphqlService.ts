import {
  DomainEndpointKey,
  getDomainGraphQLUrl,
  getPrimaryTimeoutMs,
  getSecondaryTimeoutMs,
  getRetryTimeoutMs,
  loadConfig,
} from '../config';
import { fetchWithFailover } from './fetchWithFailover';

/**
 * Executes a GraphQL query/mutation against one of the 4 isolated backend domain schemas
 * ('politi' | 'organ' | 'sports' | 'social'), defaulting to 'politi' for backward compatibility.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function fetchGraphQL<T = any>(
  query: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  variables?: Record<string, any>,
  domain: DomainEndpointKey = 'politi'
): Promise<T> {
  await loadConfig();
  const primaryEndpoint = getDomainGraphQLUrl(domain, false);
  const secondaryEndpoint = getDomainGraphQLUrl(domain, true);
  const primaryTimeoutMs = getPrimaryTimeoutMs();
  const secondaryTimeoutMs = getSecondaryTimeoutMs();
  const retryTimeoutMs = getRetryTimeoutMs();

  if (!primaryEndpoint) throw new Error('GraphQL endpoint not defined');

  const response = await fetchWithFailover(
    primaryEndpoint,
    secondaryEndpoint,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query, variables }),
    },
    primaryTimeoutMs,
    secondaryTimeoutMs,
    retryTimeoutMs
  );

  const json = await response.json();

  if (json.errors) {
    console.error(`GraphQL errors (${domain}):`, json.errors);
    throw new Error('GraphQL query failed');
  }
  return json.data;
}
