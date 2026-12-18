import {mainCompany} from '@controleonline/ui-people/src/store/people/customActions';
import {resolve_app_type} from '../../appType';
import {saveAppTypeValue} from '@controleonline/ui-people/src/store/people_domains/formatters';
const mockFetch=jest.fn();
jest.mock('@controleonline/ui-common/src/api',()=>({api:{fetch:(...args)=>mockFetch(...args)}}));
// app-ia keeps ui-people's company bootstrap, but the build is pinned to the IA app type:
// whatever the domain stored, the running app type stays IA.
it.each(['MANAGER','POS','ADMIN'])('keeps the company payload and stays on IA when the domain says %s',async type=>{
 const old=global.localStorage;const values=new Map();global.localStorage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)};
 const company={id:3,appType:type};mockFetch.mockResolvedValue(company);const commit=jest.fn();
 try{expect(await mainCompany({commit})).toBe(company);expect(values.get('app-type')).toBe(type);expect(commit).toHaveBeenCalledWith('SET_MAIN_COMPANY',company);
 expect(resolve_app_type({DOMAIN:'https://manager.controleonline.com'})).toBe('IA');
 expect(resolve_app_type({APP_TYPE:'ADMIN'})).toBe('IA');
 }finally{global.localStorage=old;}
});
it('retains the single-app-type vocabulary used by domain administration',()=>{expect(saveAppTypeValue({value:'pos'})).toBe('POS');expect(saveAppTypeValue('MANAGER')).toBe('MANAGER');});

it.each(['MANAGER', 'POS', 'ADMIN', 'ia'])('ignores a stored or configured %s application', type => {
 const old = global.localStorage;
 global.localStorage = {getItem: () => type, setItem: jest.fn()};
 try {
  expect(resolve_app_type({APP_TYPE: type, DOMAIN: 'http://localhost:8081'})).toBe('IA');
 } finally {global.localStorage = old;}
});
