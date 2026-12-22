/**
 * Two Android apps from one codebase (product flavors in android/app/build.gradle):
 *   customer flavor -> "AnniGo"          (com.annigo)          -> component "AnniGo"        -> App.tsx
 *   partner flavor  -> "AnniGo Partner"  (com.annigo.partner)  -> component "AnniGoPartner" -> PartnerApp.tsx
 * MainActivity opens the component named by BuildConfig.MAIN_COMPONENT.
 * @format
 */

import { AppRegistry } from 'react-native';

AppRegistry.registerComponent('AnniGo', () => require('./App').default);
AppRegistry.registerComponent('AnniGoPartner', () => require('./PartnerApp').default);
