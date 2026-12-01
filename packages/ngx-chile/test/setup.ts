// Angular 17 needs Zone.js and the dynamic testing platform for TestBed; every later
// major still ships both, so the same setup covers the whole supported range.
// `@angular/compiler` enables JIT compilation of the declarations under test.
import 'zone.js';
import 'zone.js/testing';
import '@angular/compiler';
import { getTestBed } from '@angular/core/testing';
import {
  BrowserDynamicTestingModule,
  platformBrowserDynamicTesting,
} from '@angular/platform-browser-dynamic/testing';

getTestBed().initTestEnvironment(BrowserDynamicTestingModule, platformBrowserDynamicTesting(), {
  teardown: { destroyAfterEach: true },
});
