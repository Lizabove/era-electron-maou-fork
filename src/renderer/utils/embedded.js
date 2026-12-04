const lineType = {
  button: 1,
  divider: 2,
  empty: 0,
  image: 4,
  'image.whole': 5,
  inColRows: 8,
  lineChart: 0,
  lineUp: 6,
  multiCol: 7,
  progress: 9,
  text: 10,
};
const engineCommand = {
  config: 6,
  copyright: 1,
  downloadEnd: 8,
  downloadFailed: 9,
  downloadStart: 7,
  newVersion: 6,
  resize: 2,
  restart: 3,
  saveConfig: 7,
  start: 4,
  version: 5,
};
Object.keys(lineType).forEach((k, i) => (lineType[k] = i + 1));
Object.keys(engineCommand).forEach((k, i) => (engineCommand[k] = i + 1));

module.exports = {
  lineType,
  engineCommand,
};
