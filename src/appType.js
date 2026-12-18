import {env as APP_ENV} from '@env';

/**
 * app-ia is a single-application build: the agents app (api-community#561).
 * ui-common/ui-layout still read `app_type` (menus are requested per app type)
 * and branch on POS/SHOP/DELIVERY, none of which exist here.
 */
export const IA_APP_TYPE = 'IA';

export const app_type_storage_key = 'app-type';

export const app_type_options = Object.freeze([IA_APP_TYPE]);

const normalizeAppType = value =>
  String(value || '')
    .trim()
    .toUpperCase();

export const normalize_app_type = normalizeAppType;

export const is_allowed_app_type = value =>
  app_type_options.includes(normalizeAppType(value));

export const read_app_type = () => IA_APP_TYPE;

// There is no application switching in app-ia.
export const set_app_type = value => normalizeAppType(value) === IA_APP_TYPE;

export const clear_app_type = () => false;

export const resolve_app_type_from_domain = () => IA_APP_TYPE;

export const resolve_base_app_type = (env = APP_ENV) => {
  const configured = normalizeAppType(env?.APP_TYPE);
  return is_allowed_app_type(configured) ? configured : IA_APP_TYPE;
};

export const resolve_app_type = (env = APP_ENV) => resolve_base_app_type(env);

export const app_type_base = resolve_base_app_type();
export const app_type = resolve_app_type();
export const is_admin_app_type = () => false;
export const is_admin_build = false;
