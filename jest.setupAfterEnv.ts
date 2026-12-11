import { configure } from '@testing-library/react-native';

// Under a loaded CI machine, screens can take more than the default 1 s to settle.
configure({ asyncUtilTimeout: 4000 });
