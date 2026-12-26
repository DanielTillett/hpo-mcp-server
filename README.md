# Unofficial Human Phenotype Ontology MCP server

Look up phenotype terms, definitions and relationships.

Keep the `HP:` prefix and leading zeros in each identifier. Use the returned term to check the meaning of a match.

## Connect a client

Use Node.js 26 or later. Run these commands in the repository directory.

```sh
npm ci
npm test
```

Replace `/absolute/path/to` with the directory that contains your checkout. Add this entry to your client’s Model Context Protocol (MCP) configuration. The client starts the server over standard input and output.

```json
{
  "mcpServers": {
    "hpo": {
      "command": "node",
      "args": [
        "/absolute/path/to/hpo-mcp-server/build/index.js"
      ]
    }
  }
}
```

## Try a request

Select `get_hpo_term` in your MCP client. Pass this JSON as the tool arguments.

```json
{
  "id": "HP:0001250"
}
```

## Use with BioClaw

Set `HPO_MCP_SERVER_PATH` in BioClaw’s `.env` to the absolute path of this checkout. Run `npm run test:pathways` from BioClaw to check the [whole suite](https://github.com/DanielTillett/bioclaw/blob/main/docs/servers.md). Prepare the other servers in the suite first.

## Operation reference

The server exposes 12 tools and 12 operations.

These tools take arguments directly. Use `tools/list` for the full schema. A dash means that the schema has no required fields.

| Tool | Required fields |
| --- | --- |
| `search_hpo_terms` | `query` |
| `get_hpo_term` | `id` |
| `get_all_hpo_terms` | — |
| `get_hpo_ancestors` | `id` |
| `get_hpo_parents` | `id` |
| `get_hpo_children` | `id` |
| `get_hpo_descendants` | `id` |
| `validate_hpo_id` | `id` |
| `get_hpo_term_path` | `id` |
| `compare_hpo_terms` | `term1`, `term2` |
| `get_hpo_term_stats` | `id` |
| `batch_get_hpo_terms` | `ids` |

## Examples

### Search and Discovery
1. **Search for seizure-related terms**:
   ```
   Search for HPO terms related to "seizure" using search_hpo_terms
   ```

2. **Search with pagination**:
   ```
   Search for "heart defect" terms with 20 results per page using search_hpo_terms
   ```

3. **Get detailed term information**:
   ```
   Get detailed information about seizure (HP:0001250) using get_hpo_term
   ```

### Hierarchical Navigation
4. **Explore term hierarchy**:
   ```
   Get all ancestors of seizure term using get_hpo_ancestors
   ```

5. **Find related terms**:
   ```
   Get direct children of nervous system abnormality using get_hpo_children
   ```

6. **Browse term descendants**:
   ```
   Get all descendant terms of seizure using get_hpo_descendants
   ```

### Analysis and Utilities
7. **Validate HPO IDs**:
   ```
   Validate if "HP:0001250" is a correct HPO ID using validate_hpo_id
   ```

8. **Get hierarchical path**:
   ```
   Show the complete path from root to seizure term using get_hpo_term_path
   ```

9. **Compare two terms**:
   ```
   Compare seizure and nervous system abnormality terms using compare_hpo_terms
   ```

10. **Get term statistics**:
    ```
    Get comprehensive statistics for seizure term using get_hpo_term_stats
    ```

11. **Batch processing**:
    ```
    Get information for multiple terms (HP:0001250, HP:0000707, HP:0001626) using batch_get_hpo_terms
    ```

12. **List all terms**:
    ```
    Browse all HPO terms with pagination using get_all_hpo_terms
    ```

## API Details

- **Base URL**: https://ontology.jax.org/api/hp/
- **Authentication**: None required (public API)
- **Rate Limiting**: Managed by client with 30-second timeout
- **Error Handling**: Comprehensive error messages and graceful degradation

## About the Human Phenotype Ontology

The HPO provides a standardized vocabulary of phenotypic abnormalities encountered in human disease. Each term describes a phenotypic abnormality, such as "Atrial septal defect" or "Intellectual disability". The HPO is:

- A flagship product of the [Monarch Initiative](https://monarchinitiative.org/)
- Part of the [Global Alliance for Genomics and Health](https://www.ga4gh.org/) (GA4GH)
- Actively developed using medical literature, Orphanet, DECIPHER, and OMIM
- Used for phenotype-driven differential diagnostics and genomic analysis

## Error handling

The server includes comprehensive error handling:
- Invalid HPO IDs are properly formatted when possible
- Network errors provide clear user-friendly messages
- API errors are passed through with context
- Parameter validation with helpful error messages

## Limitations

- Maximum result limits are enforced to prevent overwhelming responses
- Network timeouts are set to 30 seconds for stability
- Some HPO API endpoints may have their own rate limiting (handled gracefully)
