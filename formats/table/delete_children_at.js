export default function deleteChildrenAt(children, index, length) {
  children.forEachAt(index, length, (child, offset, childLength) => {
    child.deleteAt(offset, childLength);
  });
}
