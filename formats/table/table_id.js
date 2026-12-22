import getId from './get_id';

export default function tableId() {
  return `row-${getId()}`;
}
