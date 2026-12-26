import axios from 'axios';

axios.defaults.adapter = async (config) => {
  if (config.params?.q === 'incomplete') return { config, data: { totalCount: 15, terms: [] } };
  const { url, params } = config;
  const ok = (data) => ({ config, status: 200, data, headers: {} });
  function fail(status, data) {
    throw new axios.AxiosError('HTTP ' + status, undefined, config, null, {
      config,
      status,
      data,
    });
  }

  const terms = [1, 2, 3, 4].map((i) => ({
    id: 'HP:000000' + i,
    name: 'Example ' + i,
  }));
  if (url === '/search' && params.limit === 2)
    return ok({
      totalCount: 4,
      terms: terms.slice(params.page * 2, params.page * 2 + 2),
    });
  if (url === '/terms') return ok(terms);
  if (url === '/terms/HP:0000000') fail(404);
  if (url === '/terms/HP:0000009') fail(503);
  if (url === '/terms/HP:0000008') return ok('not JSON');
  if (url === '/terms/HP:0000001/parents') return ok([]);
  if (url === '/terms/HP:0000002/parents') return ok([terms[0]]);
  if (url === '/terms/HP:0000003/parents') return ok([terms[1], terms[3]]);
  if (url.endsWith('/children')) return ok(terms);
  if (url.endsWith('/descendants')) fail(503);
  if (url.endsWith('/ancestors')) return ok([terms[3], terms[0], terms[1]]);
  const term = terms.find((item) => url === '/terms/' + item.id);
  if (term) return ok(term);
  throw new Error('Unexpected request ' + url);
};
