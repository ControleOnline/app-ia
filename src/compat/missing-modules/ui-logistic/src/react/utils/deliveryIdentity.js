// app-ia stub for ui-logistic (not installed, api-community#562). Same
// people IRI resolution as ui-logistic, used by ui-layout's DefaultLayout.
const normalizeText = value => String(value ?? '').trim();

const normalizeEntityId = value => {
  if (value && typeof value === 'object') {
    return normalizeEntityId(value.value ?? value.id ?? value['@id'] ?? '');
  }
  return normalizeText(value).replace(/\D+/g, '');
};

export const resolveCurrentPeopleIri = user => {
  const peopleId = normalizeEntityId(
    user?.people ?? user?.peopleId ?? user?.person ?? user?.personId ?? '',
  );
  return peopleId ? `/people/${peopleId}` : '';
};
