import { existsSync, lstatSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { execSync } from 'node:child_process';

// This script fixes Windows MAX_PATH (260 char limit) issues during Android CMake builds
// for React Native New Architecture libraries (reanimated, gesture-handler, screens, etc.).
// It creates junctions so external source folders appear inside each library's android/ dir,
// avoiding deeply nested CMake object paths like CMakeFiles/.../D_/reactNative/.../foo.cpp.o.

if (process.platform !== 'win32') {
  process.exit(0);
}

const root = process.cwd();

function createJunction(linkPath, targetPath) {
  if (!existsSync(targetPath)) {
    mkdirSync(targetPath, { recursive: true });
  }
  try {
    const stat = lstatSync(linkPath);
    if (existsSync(linkPath)) {
      return; // Link exists and target is valid
    }
    // Broken link/junction, remove it so mklink doesn't fail
    rmSync(linkPath, { recursive: true, force: true });
  } catch {
    // Does not exist, proceed
  }
  try {
    execSync(`cmd /c "mklink /J \"${linkPath}\" \"${targetPath}\""`, { stdio: 'ignore' });
    console.log(`Created junction: ${linkPath} -> ${targetPath}`);
  } catch (err) {
    console.warn(`Could not create junction ${linkPath}:`, err.message);
  }
}

function replaceInFile(filePath, search, replacement) {
  if (!existsSync(filePath)) return;
  const content = readFileSync(filePath, 'utf8');
  if (content.includes(replacement)) return;
  if (typeof search === 'string' ? content.includes(search) : search.test(content)) {
    writeFileSync(filePath, content.replace(search, replacement), 'utf8');
    console.log(`Patched ${filePath}`);
  }
}

function setOrReplaceObjectPathMax(filePath, max = 250) {
  if (!existsSync(filePath)) return;
  let content = readFileSync(filePath, 'utf8');
  content = content.replace(/\n*set\(CMAKE_OBJECT_PATH_MAX\s+\d+\)/g, '');
  if (content.includes('cmake_minimum_required')) {
    content = content.replace(/(cmake_minimum_required\([^\)]+\))/, `$1\nset(CMAKE_OBJECT_PATH_MAX ${max})`);
    writeFileSync(filePath, content, 'utf8');
    console.log(`Set CMAKE_OBJECT_PATH_MAX ${max} in ${filePath}`);
  }
}

// 1. Junctions
createJunction(
  join(root, 'node_modules', 'react-native-reanimated', 'android', 'Common'),
  join(root, 'node_modules', 'react-native-reanimated', 'Common')
);
createJunction(
  join(root, 'node_modules', 'react-native-reanimated', 'Common', 'NativeView', 'cgen'),
  join(root, 'node_modules', 'react-native-reanimated', 'Common', 'NativeView', 'react', 'renderer', 'components', 'rnreanimated')
);
createJunction(
  join(root, 'node_modules', 'react-native-worklets', 'android', 'Common'),
  join(root, 'node_modules', 'react-native-worklets', 'Common')
);

// Gesture handler junctions to avoid deeply nested codegen and shadowNodes paths
const ghAndroid = join(root, 'node_modules', 'react-native-gesture-handler', 'android');
createJunction(
  join(ghAndroid, 'shared'),
  join(root, 'node_modules', 'react-native-gesture-handler', 'shared')
);
createJunction(
  join(ghAndroid, 'sn'),
  join(root, 'node_modules', 'react-native-gesture-handler', 'shared', 'shadowNodes', 'react', 'renderer', 'components', 'rngesturehandler_codegen')
);
createJunction(
  join(ghAndroid, 'cgen'),
  join(ghAndroid, 'build', 'generated', 'source', 'codegen', 'jni', 'react', 'renderer', 'components', 'rngesturehandler_codegen')
);
createJunction(
  join(ghAndroid, 'cgen_root'),
  join(ghAndroid, 'build', 'generated', 'source', 'codegen', 'jni')
);

createJunction(
  join(root, 'node_modules', 'react-native-screens', 'android', 'common'),
  join(root, 'node_modules', 'react-native-screens', 'common')
);
createJunction(
  join(root, 'node_modules', 'react-native-safe-area-context', 'android', 'common'),
  join(root, 'node_modules', 'react-native-safe-area-context', 'common')
);
createJunction(
  join(root, 'node_modules', 'react-native-svg', 'android', 'common'),
  join(root, 'node_modules', 'react-native-svg', 'common')
);

// Datetime picker junction
const dtAndroid = join(root, 'node_modules', '@react-native-community', 'datetimepicker', 'android');
createJunction(
  join(dtAndroid, 'build', 'generated', 'source', 'codegen', 'jni', 'cgen'),
  join(dtAndroid, 'build', 'generated', 'source', 'codegen', 'jni', 'react', 'renderer', 'components', 'RNDateTimePickerCGen')
);

// Google Mobile Ads junction
const gmaJni = join(root, 'node_modules', 'react-native-google-mobile-ads', 'android', 'generated', 'jni');
createJunction(
  join(gmaJni, 'cgen'),
  join(gmaJni, 'react', 'renderer', 'components', 'RNGoogleMobileAdsSpec')
);

// 2. Set CMAKE_OBJECT_PATH_MAX to 250 (standard CMake Windows default)
const cmakeFilesToSetMax = [
  join(root, 'node_modules', 'react-native', 'ReactAndroid', 'cmake-utils', 'ReactNative-application.cmake'),
  join(root, 'node_modules', 'react-native-reanimated', 'android', 'CMakeLists.txt'),
  join(root, 'node_modules', 'react-native-gesture-handler', 'android', 'CMakeLists.txt'),
  join(root, 'node_modules', 'react-native-screens', 'android', 'src', 'main', 'jni', 'CMakeLists.txt'),
  join(root, 'node_modules', 'react-native-safe-area-context', 'android', 'src', 'main', 'jni', 'CMakeLists.txt'),
  join(root, 'node_modules', 'react-native-svg', 'android', 'src', 'main', 'jni', 'CMakeLists.txt'),
  join(root, 'node_modules', 'react-native-worklets', 'android', 'CMakeLists.txt'),
];

for (const file of cmakeFilesToSetMax) {
  setOrReplaceObjectPathMax(file, 250);
}

// 3. Patches to source directories in CMakeLists
replaceInFile(
  join(root, 'node_modules', 'react-native-reanimated', 'android', 'CMakeLists.txt'),
  'set(COMMON_CPP_DIR "${CMAKE_SOURCE_DIR}/../Common/cpp")',
  'set(COMMON_CPP_DIR "${CMAKE_SOURCE_DIR}/Common/cpp")'
);
replaceInFile(
  join(root, 'node_modules', 'react-native-reanimated', 'android', 'CMakeLists.txt'),
  'set(NATIVEVIEW_DIR "${CMAKE_SOURCE_DIR}/../Common/NativeView")',
  'set(NATIVEVIEW_DIR "${CMAKE_SOURCE_DIR}/Common/NativeView")'
);
replaceInFile(
  join(root, 'node_modules', 'react-native-reanimated', 'Common', 'NativeView', 'CMakeLists.txt'),
  'set(CODEGEN_OVERWRITTEN_COMPONENTS_DIR ${CODEGEN_OVERWRITTEN_JNI_DIR}/react/renderer/components/rnreanimated)',
  'set(CODEGEN_OVERWRITTEN_COMPONENTS_DIR cgen)'
);

replaceInFile(
  join(root, 'node_modules', 'react-native-worklets', 'android', 'CMakeLists.txt'),
  'set(COMMON_CPP_DIR "${CMAKE_SOURCE_DIR}/../Common/cpp")',
  'set(COMMON_CPP_DIR "${CMAKE_SOURCE_DIR}/Common/cpp")'
);

// Patch gesture handler to use short junction paths
const ghCMake = join(ghAndroid, 'CMakeLists.txt');
if (existsSync(ghCMake)) {
  let ghContent = readFileSync(ghCMake, 'utf8');
  // Replace source globs
  ghContent = ghContent.replace(
    /file\(GLOB(?:_RECURSE)? rn_gesture_handler_SRCS[^\)]+\)[\r\n]+file\(GLOB(?:_RECURSE)? rn_gesture_handler_codegen_SRCS[^\)]+\)/,
    'file(GLOB rn_gesture_handler_SRCS CONFIGURE_DEPENDS sn/*.cpp)\nfile(GLOB rn_gesture_handler_codegen_SRCS CONFIGURE_DEPENDS cgen/*.cpp cgen_root/*.cpp)'
  );
  // Replace include directories block
  ghContent = ghContent.replace(
    /(?:target_include_directories\(react_codegen_rngesturehandler_codegen[^\)]+\)[\r\n]*)+/,
    'target_include_directories(react_codegen_rngesturehandler_codegen PUBLIC shared/shadowNodes sn cgen ./build/generated/source/codegen/jni)\n'
  );
  writeFileSync(ghCMake, ghContent, 'utf8');
  console.log(`Patched ${ghCMake}`);
}

replaceInFile(
  join(dtAndroid, 'build', 'generated', 'source', 'codegen', 'jni', 'CMakeLists.txt'),
  'file(GLOB react_codegen_SRCS CONFIGURE_DEPENDS *.cpp react/renderer/components/RNDateTimePickerCGen/*.cpp)',
  'file(GLOB react_codegen_SRCS CONFIGURE_DEPENDS *.cpp cgen/*.cpp)'
);

replaceInFile(
  join(gmaJni, 'CMakeLists.txt'),
  'file(GLOB react_codegen_SRCS CONFIGURE_DEPENDS *.cpp react/renderer/components/RNGoogleMobileAdsSpec/*.cpp)',
  'file(GLOB react_codegen_SRCS CONFIGURE_DEPENDS *.cpp cgen/*.cpp)'
);

replaceInFile(
  join(root, 'node_modules', 'react-native-screens', 'android', 'src', 'main', 'jni', 'CMakeLists.txt'),
  'set(LIB_COMMON_DIR ${LIB_ANDROID_DIR}/../common/cpp)',
  'set(LIB_COMMON_DIR ${LIB_ANDROID_DIR}/common/cpp)'
);

replaceInFile(
  join(root, 'node_modules', 'react-native-safe-area-context', 'android', 'src', 'main', 'jni', 'CMakeLists.txt'),
  'set(LIB_COMMON_DIR ${LIB_ANDROID_DIR}/../common/cpp)',
  'set(LIB_COMMON_DIR ${LIB_ANDROID_DIR}/common/cpp)'
);

replaceInFile(
  join(root, 'node_modules', 'react-native-svg', 'android', 'src', 'main', 'jni', 'CMakeLists.txt'),
  'set(RNSVG_COMMON_DIR ${RNSVG_ANDROID_DIR}/../common/cpp)',
  'set(RNSVG_COMMON_DIR ${RNSVG_ANDROID_DIR}/common/cpp)'
);
