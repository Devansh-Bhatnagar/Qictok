import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import App from '../App';

test('renders QICTOK app shell cleanly', async () => {
  jest.useFakeTimers();
  let tree: ReactTestRenderer.ReactTestRenderer | undefined;
  await ReactTestRenderer.act(async () => {
    tree = ReactTestRenderer.create(<App />);
  });
  expect(tree?.toJSON()).toBeTruthy();
  jest.runOnlyPendingTimers();
  jest.useRealTimers();
});
