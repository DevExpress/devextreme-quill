import Uploader from '../../../modules/uploader';
import { Range } from '../../../core/selection';
import sanitizeSvg from '../../../utils/sanitize_svg';

describe('Uploader', function () {
  describe('image uploading', function () {
    [
      {
        name: 'test.png',
        type: 'image/png',
      },
      {
        name: 'test.jpeg',
        type: 'image/jpeg',
      },
      {
        name: 'test.pjpeg',
        type: 'image/pjpeg',
      },
      {
        name: 'test.gif',
        type: 'image/gif',
      },
      {
        name: 'test.webp',
        type: 'image/webp',
      },
      {
        name: 'test.bmp',
        type: 'image/bmp',
      },
      {
        name: 'test.svg',
        type: 'image/svg+xml',
      },
      {
        name: 'test.icon',
        type: 'image/vnd.microsoft.icon',
      },
      {
        name: 'test.html',
        type: 'text/html',
        isNotImage: true,
      },
    ].forEach((file) => {
      it(`upload ${file.name}`, function () {
        const testRange = new Range(0);
        let uploads = [];

        const quillMock = {
          root: {
            addEventListener: () => {},
          },
        };

        const uploaderInstance = new Uploader(quillMock, {
          mimetypes: Uploader.DEFAULTS.mimetypes,
          handler: (range, files) => {
            uploads = files;
          },
        });

        uploaderInstance.upload(testRange, [file]);

        expect(uploads.length).toStrictEqual(file.isNotImage ? 0 : 1);
      });
    });

    it('should not prevent default when no files to drop', function () {
      const quillMock = {
        root: document.createElement('input'),
      };

      new Uploader(quillMock);
      const dataTransferInstance = new DataTransfer();
      dataTransferInstance.setData('text/plain', 'just text');
      const dropEvent = new DragEvent('drop', {
        dataTransfer: dataTransferInstance,
        cancelable: true,
      });

      quillMock.root.dispatchEvent(dropEvent);

      expect(dropEvent.defaultPrevented).toBe(false);
    });

    it('should prevent default on drop files', function () {
      const quillMock = {
        root: document.createElement('input'),
        selection: {
          normalizeNative: () => null,
          normalizedToRange: () => null,
        },
      };

      new Uploader(quillMock, { mimetypes: Uploader.DEFAULTS.mimetypes });
      const dataTransferInstance = new DataTransfer();
      const fileContent = ['<u>test</u>'];

      dataTransferInstance.setData('text/plain', 'just text');
      dataTransferInstance.items.add(
        new File([new Blob(fileContent, { type: 'text/html' })], 'test.html'),
      );

      const dropEvent = new DragEvent('drop', {
        dataTransfer: dataTransferInstance,
        cancelable: true,
      });

      quillMock.root.dispatchEvent(dropEvent);

      expect(dropEvent.defaultPrevented).toBe(true);
    });

    [
      {
        preventValue: true,
      },
      {
        preventValue: false,
      },
      {
        preventValue: false,
        forceUpload: true,
      },
    ].forEach((data) => {
      it(`check preventImageUploading ${data.preventValue}`, function () {
        const testRange = new Range(0);
        const file = {
          name: 'test.png',
          type: 'image/png',
        };
        const expectedUploadsCount = data.preventValue && !data.forceUpload ? 0 : 1;
        let uploads = [];

        const quillMock = {
          root: {
            addEventListener: () => {},
          },
        };

        const uploaderInstance = new Uploader(quillMock, {
          mimetypes: Uploader.DEFAULTS.mimetypes,
          handler: (range, files) => {
            uploads = files;
          },
        });

        uploaderInstance.preventImageUploading(!data.preventValue);
        uploaderInstance.preventImageUploading(data.preventValue);

        uploaderInstance.upload(testRange, [file], data.forceUpload);

        expect(uploaderInstance.preventImageUploading()).toStrictEqual(
          data.preventValue,
        );
        expect(uploads.length).toStrictEqual(expectedUploadsCount);
      });
    });

    describe('SVG uploading', function () {
      function uploadFiles(files) {
        return new Promise((resolve) => {
          const quillMock = {
            updateContents: resolve,
            setSelection: () => {},
          };
          Uploader.DEFAULTS.handler.call({ quill: quillMock }, new Range(0, 0), files, 'image');
        });
      }

      it('should sanitize SVG before converting to data URL', async function () {
        const unsanitized = '<svg><script>alert(1)</script><circle cx="1" cy="2" r="3"/></svg>';
        const file = new File([unsanitized], 'icon.svg', { type: 'image/svg+xml' });

        const delta = await uploadFiles([file]);

        expect(delta && delta.ops && delta.ops.length).toBeGreaterThan(0);
        const insertOp = delta.ops.find((op) => op.insert && op.insert.image);
        expect(insertOp).toBeDefined();
        const dataUrl = insertOp.insert.image;
        expect(dataUrl.startsWith('data:image/svg+xml;base64,')).toBe(true);
        const base64 = dataUrl.split(',')[1];
        const decoded = window.atob(base64);
        expect(decoded.includes('<script')).toBe(false);
        expect(decoded.includes('<circle')).toBe(true);
        const expected = sanitizeSvg(unsanitized);
        expect(decoded).toStrictEqual(expected);
      });

      it('should not sanitize non-SVG and keep original content (including <script> text) in data URL', async function () {
        const pngContent = 'PNGDATA<script>alert(2)</script>';
        const file = new File([pngContent], 'test.png', { type: 'image/png' });

        const delta = await uploadFiles([file]);

        const insertOp = delta.ops.find((op) => op.insert && op.insert.image);
        const dataUrl = insertOp.insert.image;
        const decoded = window.atob(dataUrl.split(',')[1]);

        expect(dataUrl.startsWith('data:image/png;base64,')).toBe(true);
        expect(decoded).toStrictEqual(pngContent);
        expect(decoded.includes('<script>alert(2)</script>')).toBe(true);
      });

      it('should process mixed SVG and other types of images correctly', async function () {
        const svgRaw = '<svg><circle cx="5" cy="5" r="2"/></svg>';
        const pngRaw = 'RAWPNG';
        const svgFile = new File([svgRaw], 'a.svg', { type: 'image/svg+xml' });
        const pngFile = new File([pngRaw], 'b.png', { type: 'image/png' });

        const delta = await uploadFiles([svgFile, pngFile]);

        const images = delta.ops
          .filter((op) => op.insert && op.insert.image)
          .map((op) => op.insert.image);

        expect(images.length).toStrictEqual(2);

        const [first, second] = images;

        expect(first.startsWith('data:image/svg+xml;base64,')).toBe(true);
        expect(second.startsWith('data:image/png;base64,')).toBe(true);

        const decodedSvg = window.atob(first.split(',')[1]);
        const decodedPng = window.atob(second.split(',')[1]);

        expect(decodedSvg).toStrictEqual(sanitizeSvg(svgRaw));
        expect(decodedPng).toStrictEqual(pngRaw);
      });

      it('should handle invalid SVG returning null sanitized result', async function () {
        const invalidSvg = '<div>not svg</div>';
        const file = new File([invalidSvg], 'bad.svg', { type: 'image/svg+xml' });

        const delta = await uploadFiles([file]);

        const insertOp = delta.ops.find((op) => op.insert && op.insert.image);
        const dataUrl = insertOp.insert.image;
        const decoded = window.atob(dataUrl.split(',')[1]);

        expect(decoded).toStrictEqual('null');
      });
    });
  });
});
