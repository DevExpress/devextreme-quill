import Quill from '../quill';
import CodeBlock, { CodeBlockContainer } from '../formats/code';
import '../assets/core.styl';
import './helpers/unit';

// Syntax version will otherwise be registered
Quill.register(CodeBlockContainer, true);
Quill.register(CodeBlock, true);
