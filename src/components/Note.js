import React, { Component } from 'react';

class Note extends Component {
  constructor(props) {
    super(props);
    this.state = {
      title: props.note && props.note.title ? props.note.title : '',
      content: props.note && props.note.content ? props.note.content : '',
      autosaveStatus: '' // '', 'Saving...', 'Saved', 'Error'
    };
    this._autosaveTimer = null;
    this._lastSavedSnapshot = {
      title: props.note && props.note.title ? props.note.title : '',
      content: props.note && props.note.content ? props.note.content : ''
    };
  }

  componentWillReceiveProps(nextProps) {
    // When switching notes (or entering create mode), reset local editable state.
    const nextId = nextProps.note ? nextProps.note.id : undefined;
    const currentId = this.props.note ? this.props.note.id : undefined;
    if (nextId !== currentId) {
      const title = nextProps.note && nextProps.note.title ? nextProps.note.title : '';
      const content = nextProps.note && nextProps.note.content ? nextProps.note.content : '';
      this.setState({ title, content, autosaveStatus: '' });
      this._lastSavedSnapshot = { title, content };
      if (this._autosaveTimer) {
        clearTimeout(this._autosaveTimer);
        this._autosaveTimer = null;
      }
    }
  }

  componentWillUnmount() {
    if (this._autosaveTimer) {
      clearTimeout(this._autosaveTimer);
    }
  }

  onSubmit(e) {
    e.preventDefault();
    const formData = {
      title: this.state.title,
      content: this.state.content
    };
    this.props.submitNote(formData, this.props.note.id);
  }

  onTagSubmit(e) {
    e.preventDefault();
    const formData = {
      name: this.name.value
    }
    this.props.submitTag(formData, this.props.note.id)
    this.props.closeTagForm();
  }

  // PUBLIC_INTERFACE
  onFieldChange = (field) => (e) => {
    /** Update local form state and trigger autosave for existing notes (debounced). */
    const value = e.target.value;
    this.setState({ [field]: value }, () => {
      this.scheduleAutosave();
    });
  }

  scheduleAutosave() {
    // Only autosave existing notes (must have id). New note creation still uses Submit.
    const noteId = this.props.note ? this.props.note.id : undefined;
    if (noteId === undefined) return;

    if (this._autosaveTimer) clearTimeout(this._autosaveTimer);

    this._autosaveTimer = setTimeout(() => {
      const snapshot = { title: this.state.title, content: this.state.content };
      const noChanges =
        snapshot.title === this._lastSavedSnapshot.title &&
        snapshot.content === this._lastSavedSnapshot.content;
      if (noChanges) return;

      this.setState({ autosaveStatus: 'Saving...' });

      // Reuse existing submitNote -> PATCH for id, and keep user on editor by preventing toggle in App.
      // NOTE: submitNote in App closes the editor. For autosave we need to avoid closing.
      // So we call the API via submitNote only when it doesn't close - but current App closes always.
      // Therefore, for autosave we call submitNote with a 3rd flag if provided; else we fallback to direct call is not available.
      if (typeof this.props.autosaveNote === 'function') {
        this.props.autosaveNote(snapshot, noteId)
          .then(() => {
            this._lastSavedSnapshot = snapshot;
            this.setState({ autosaveStatus: 'Saved' });
            setTimeout(() => this.setState({ autosaveStatus: '' }), 1200);
          })
          .catch(() => {
            this.setState({ autosaveStatus: 'Error' });
          });
      }
    }, 600);
  }
  
  renderTagForm(note) {
    if ( note.id !== undefined) {
      if(!this.props.newTag) {
        return (
          <span>
            Tag your note:
            <i 
              className="tag-button material-icons"
              onClick={() => this.props.showTagForm()}
            >
              add circle
            </i>
          </span>
        );
      } else {
        return (
          <form onSubmit={(e) => this.onTagSubmit(e)}>
            <input
              className="tag-input"
              type="text"
              placeholder="Tag Name..."
              ref={(input) => this.name = input}
            />
          </form>
        );
      }
    }
  }

  renderTags (note) {
    if (note.tags) {
      return note.tags.map((tag, index) =>
        <div
          className="tag"
          key={index}
          onClick={(e) => this.props.deleteTag(note.id, tag.id)}
        >
          <span className="delete">
            <i className="material-icons">delete</i>
          </span>
          {tag.name}
        </div>
      );
    }
  }

  render() {
    const { note, closeTagForm } = this.props;
    return(
      <div className="note-container">
        <h2>Edit This Note</h2>
        <div style={{ height: '18px', marginBottom: '6px', fontFamily: "'Assistant', sans-serif", color: '#7f8c8d' }}>
          {this.state.autosaveStatus}
        </div>
        <form
          className="note-form"
          onSubmit={(e) => this.onSubmit(e)}
          onClick={() => closeTagForm()}
        >
          <div className="note-title">
            <input
              className="note-title-input"
              type="text"
              placeholder="Note Title..."
              value={this.state.title}
              onChange={this.onFieldChange('title')}
            />
          </div>
          <div className="note-textarea-container">
            <textarea
              className="note-textarea"
              placeholder="Type Here..."
              value={this.state.content}
              onChange={this.onFieldChange('content')}
            />
          </div>
          <input className="note-button" type="submit" value="Submit" />
        </form>
        <div className="tag-container">
          <div className="tag-button-container">
            {this.renderTagForm(note)}
          </div>
          <div className="tag-list-container">
            {this.renderTags(note)}
          </div>
        </div>
      </div>
    );
  }
}

export default Note;