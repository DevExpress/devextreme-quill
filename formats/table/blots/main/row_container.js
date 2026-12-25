import Container from '../../../../blots/container';
import { TABLE_FORMATS } from '../../attributors/table';

class RowContainer extends Container {
  optimize(...args) {
    if (
      this.statics.requiredContainer
      && !(this.parent instanceof this.statics.requiredContainer)
    ) {
      const domNode = this.children.head.children.head.children?.head?.domNode || null;
      const formats = {};

      if (domNode) {
        Object.keys(TABLE_FORMATS).forEach((format) => {
          const value = domNode.dataset[format.toLowerCase()];

          if (value) {
            formats[format] = value;
          }
        });
      }

      this.wrap(this.statics.requiredContainer.blotName, formats);
    }

    super.optimize(...args);
  }
}

export default RowContainer;
