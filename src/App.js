import React, { Component } from 'react';
import './App.css';
import Nav from './components/Nav';
import List from './components/List';
import Note from './components/Note';
import axios from 'axios';
import urlFor from './helpers/urlFor';
import Flash from './components/Flash';

class App extends Component {
  constructor() {
    super();
    this.state = {
      showNote: false,
      notes: [],
      note: {},
      newTag: false,
      error: '',
      searchQuery: '',
      page: 1,
      perPage: 12,
      hasMore: true,
      isLoadingNotes: false
    };
  }

  toggleNote = () => {
    this.setState({
      showNote: ! this.state.showNote,
      note: {}
    })
  }

  getNotes = (options = {}) => {
    const nextQuery =
      options.searchQuery !== undefined ? options.searchQuery : this.state.searchQuery;
    const nextPage = options.page !== undefined ? options.page : this.state.page;
    const nextPerPage = options.perPage !== undefined ? options.perPage : this.state.perPage;

    this.setState({ isLoadingNotes: true });

    // Rails API expectation:
    // - Search: `search` (string)
    // - Pagination: `page` and `per_page`
    // Note: we omit empty search to avoid sending `search=`.
    const params = {
      page: nextPage,
      per_page: nextPerPage
    };
    if (nextQuery && nextQuery.trim().length > 0) {
      params.search = nextQuery.trim();
    }

    axios
      .get(urlFor('notes'), { params })
      .then((res) => {
        const notes = Array.isArray(res.data) ? res.data : [];
        this.setState({
          notes,
          searchQuery: nextQuery,
          page: nextPage,
          perPage: nextPerPage,
          // If the server returns fewer than per_page items, we assume there's no next page.
          hasMore: notes.length >= nextPerPage,
          isLoadingNotes: false
        });
      })
      .catch((err) => {
        this.setState({ isLoadingNotes: false });
        console.log(err.response ? err.response.data : err);
      });
  }

  // PUBLIC_INTERFACE
  setSearchQuery = (searchQuery) => {
    /** Update search query and refresh notes from page 1. */
    this.getNotes({ searchQuery, page: 1 });
  }

  // PUBLIC_INTERFACE
  goToPage = (page) => {
    /** Navigate to a specific page number and refresh notes. */
    if (!page || page < 1) return;
    this.getNotes({ page });
  }

  getNote = (id) => {
    axios.get(urlFor(`notes/${id}`))
    .then((res) => this.setState({note: res.data, showNote: true }) )
    .catch((err) => console.log(err.response.data) );
  }

  performSubmissionRequest = (data, id) => {
    if (id) {
      return axios.patch(urlFor(`notes/${id}`), data);
    } else {
      return axios.post(urlFor('notes'), data);
    }
  }

  submitNote = (data, id) => {
    this.performSubmissionRequest(data, id)
    .then((res) => {
      this.setState({ showNote: false });
      // Refresh current list view (preserve current search/page).
      this.getNotes();
    })
    .catch((err) => {
      const { errors } = err.response.data;
      if (errors.content) {
        this.setState({ error: "Missing Note Content!" });
      } else if (errors.title) {
        this.setState({ error: "Missing Note Title!" });
      }
    });
  }

  deleteNote = (id) => {
    const newNotesState = this.state.notes.filter((note) => note.id !== id );
    axios.delete(urlFor(`notes/${id}`) )
    .then((res) => {
      this.setState({ notes: newNotesState });
      // If we deleted the last item on a page, try stepping back a page.
      if (newNotesState.length === 0 && this.state.page > 1) {
        this.getNotes({ page: this.state.page - 1 });
      }
    })
    .catch((err) => console.log(err.response.data) );
  }

  showTagForm = () => {
    this.setState({ newTag: true });
  }

  closeTagForm = () => {
    this.setState({ newTag: false });
  }
  
  submitTag = (data, noteId) => {
    axios.post(urlFor(`notes/${noteId}/tags`), data)
    .then((res) => this.getNote(noteId) )
    .catch((err) => {
      const { errors } = err.response.data;
      if (errors.name) {
        this.setState({ error: "Missing Tag Name!" })
      } else if (errors.title) {

      }
    });
  }

  deleteTag = (noteId, id) => {
    axios.delete(urlFor(`/tags/${id}`))
    .then((res) => this.getNote(noteId) )
    .catch((err) => console.log(err.response.body))
  }

  resetError = () => {
    this.setState({ error: '' });
  }

  render() {
    const { showNote, notes, note, newTag, error, searchQuery, page, perPage, hasMore, isLoadingNotes } = this.state;

    return (
      <div className="App">
        <Nav toggleNote={this.toggleNote} showNote={showNote} />
        {error && <Flash error={error} resetError={this.resetError} />}
        <br />
        { showNote ?
            <Note
              note={note}
              newTag={newTag}
              submitNote={this.submitNote}
              showTagForm={this.showTagForm}
              closeTagForm={this.closeTagForm}
              submitTag={this.submitTag}
              deleteTag={this.deleteTag}
            />
            :
            <List 
              getNotes={this.getNotes}
              notes={notes}
              getNote={this.getNote}
              deleteNote={this.deleteNote}
              searchQuery={searchQuery}
              setSearchQuery={this.setSearchQuery}
              page={page}
              perPage={perPage}
              hasMore={hasMore}
              isLoadingNotes={isLoadingNotes}
              goToPage={this.goToPage}
            /> }
      </div>
    );
  }
}

export default App;
