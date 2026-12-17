export const incidentSearchIndex = {
  title: 'text',
  description: 'text',
  service: 'text',
  rootCause: 'text',
  fix: 'text',
  impact: 'text',
  contributingFactors: 'text',
};

export const incidentSearchIndexOptions = {
  name: 'incident_search_text',
  weights: {
    title: 8,
    description: 5,
    service: 4,
    rootCause: 3,
    fix: 2,
    impact: 1,
    contributingFactors: 1,
  },
};

export const previousIncidentSearchIndexName = 'title_text_description_text_service_text';
