import { callSignal } from '../call-scope.js';
/**
 * HPO API Client - Handles HTTP requests to the Human Phenotype Ontology API
 * Base URL: https://ontology.jax.org/api/hp/
 */

import axios, { AxiosInstance } from 'axios';
import {
  OntologyTerm,
  SearchResult,
  SearchParams,
  HierarchyParams,
  ApiResponse,
} from '../types/hpo.js';

export class HPOApiClient {
  private readonly client: AxiosInstance;
  private readonly baseURL = 'https://ontology.jax.org/api/hp';

  constructor() {
    this.client = axios.create({
      baseURL: this.baseURL,
      timeout: 30000,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'HPO-MCP-Server/1.0.0',
      },
    });
    this.client.interceptors.request.use((config) => {
      config.signal = callSignal(config.signal as AbortSignal | undefined);
      return config;
    });
  }

  private async request<T>(load: () => Promise<T>): Promise<ApiResponse<T>> {
    try {
      return { data: await load(), status: 200 };
    } catch (error) {
      const status = axios.isAxiosError(error)
        ? error.response?.status
        : undefined;
      return {
        status: status ?? 500,
        error: error instanceof Error ? error.message : 'HPO request failed',
      };
    }
  }

  private checkTerms(data: unknown): OntologyTerm[] {
    if (
      !Array.isArray(data) ||
      data.some((term) => !term?.id || typeof term.name !== 'string')
    ) {
      throw new Error('Invalid HPO term response');
    }
    return data;
  }

  async searchTerms({
    q,
    max = 20,
    offset = 0,
  }: SearchParams): Promise<ApiResponse<SearchResult>> {
    return this.request(async () => {
      const load = async (page: number) => {
        const { data } = await this.client.get('/search', {
          params: { q, page, limit: max },
        });
        if (!Number.isInteger(data?.totalCount))
          throw new Error('Invalid HPO search response');
        if (page * max < data.totalCount && !data.terms?.length)
          throw new Error('Incomplete HPO result page');
        return {
          terms: this.checkTerms(data.terms),
          totalResults: data.totalCount,
        };
      };
      const page = Math.floor(offset / max);
      const { terms, totalResults } = await load(page);
      const result = terms.slice(offset % max);
      if (offset % max && (page + 1) * max < totalResults) {
        result.push(...(await load(page + 1)).terms);
      }
      return { terms: result.slice(0, max), totalResults };
    });
  }

  private id(value: string) {
    if (!this.isValidHPOId(value)) throw new Error('Invalid HPO identifier');
    return this.formatHPOId(value);
  }

  async getTerm(id: string): Promise<ApiResponse<OntologyTerm>> {
    return this.request(async () => {
      const { data } = await this.client.get(`/terms/${this.id(id)}`);
      return this.checkTerms([data])[0];
    });
  }

  // Only search supports server-side pagination.
  private async page(path: () => string, offset: number, max?: number) {
    const result = await this.request(() =>
      this.client
        .get(path())
        .then((response) => this.checkTerms(response.data)),
    );
    const terms = result.data;
    return {
      ...result,
      total: terms?.length ?? 0,
      data: terms?.slice(offset, max === undefined ? undefined : offset + max),
    };
  }

  getAllTerms(max = 20, offset = 0) {
    return this.page(() => '/terms', offset, max);
  }

  private related(relation: string, { id, max, offset = 0 }: HierarchyParams) {
    return this.page(() => `/terms/${this.id(id)}/${relation}`, offset, max);
  }

  getAncestors(params: HierarchyParams) {
    return this.related('ancestors', params);
  }
  getParents(params: HierarchyParams) {
    return this.related('parents', params);
  }
  getChildren(params: HierarchyParams) {
    return this.related('children', params);
  }
  getDescendants(params: HierarchyParams) {
    return this.related('descendants', params);
  }

  formatHPOId(id: string): string {
    return id
      .trim()
      .toUpperCase()
      .replace(/^(\d{7})$/, 'HP:$1');
  }

  isValidHPOId(id: string): boolean {
    return /^HP:\d{7}$/.test(this.formatHPOId(id));
  }
}
