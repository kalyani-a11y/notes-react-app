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
      filters: {
        tag: ''
      },
      selectedNoteIds: {},
      page: 1,
      perPage: 12,
      hasMore: true,
      isLoadingNotes: false,
      isBulkDeleting: false
    };
  }

  toggleNote = () => {
    this.setState({
      showNote: ! this.state.showNote,
      note: {}
    })
  }

  // PUBLIC_INTERFACE
  setFilter = (partialFilters) => {
    /** Update list filters and refresh notes from page 1 (preserves server-side search + pagination flow). */
    const nextFilters = { ...this.state.filters, ...partialFilters };
    this.setState({ filters: nextFilters }, () => {
      this.getNotes({ page: 1 });
    });
  }

  // PUBLIC_INTERFACE
  toggleNoteSelection = (noteId) => {
    /** Toggle bulk-selection checkbox for a note id. */
    this.setState((prev) => {
      const nextSelected = { ...prev.selectedNoteIds };
      if (nextSelected[noteId]) {
        delete nextSelected[noteId];
      } else {
        nextSelected[noteId] = true;
      }
      return { selectedNoteIds: nextSelected };
    });
  }

  // PUBLIC_INTERFACE
  clearSelection = () => {
    /** Clear all selected notes (bulk actions). */
    this.setState({ selectedNoteIds: {} });
  }

  // PUBLIC_INTERFACE
  bulkDeleteSelectedNotes = () => {
    /**
     * Bulk delete selected notes.
     * Uses existing REST delete endpoint per note (no server bulk endpoint assumed).
     * Refreshes current list view after completion.
     */
    const ids = Object.keys(this.state.selectedNoteIds)
      .filter((k) => this.state.selectedNoteIds[k])
      .map((k) => parseInt(k, 10))
      .filter((n) => !Number.isNaN(n));

    if (ids.length === 0) return;

    const confirmed = window.confirm(`Delete ${ids.length} selected note(s)? This cannot be undone.`);
    if (!confirmed) return;

    this.setState({ isBulkDeleting: true });

    // Delete in parallel; for large lists consider throttling, but typical page size is small (perPage=12).
    const deletePromises = ids.map((id) => axios.delete(urlFor(`notes/${id}`)));

    Promise.allSettled(deletePromises)
      .then((results) => {
        const failed = results.filter((r) => r.status === 'rejected').length;
        if (failed > 0) {
          this.setState({ error: `Failed to delete ${failed} note(s). Please retry.` });
        }

        this.setState({ selectedNoteIds: {} });

        // Refresh current list view (preserve current search/page/filters).
        this.getNotes();
      })
      .finally(() => {
        this.setState({ isBulkDeleting: false });
      });
  }

  getNotes = (options = {}) => {
    const nextQuery =
      options.searchQuery !== undefined ? options.searchQuery : this.state.searchQuery;
    const nextPage = options.page !== undefined ? options.page : this.state.page;
    const nextPerPage = options.perPage !== undefined ? options.perPage : this.state.perPage;
    const nextFilters = this.state.filters;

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

    // Filtering:
    // We avoid assuming server support for arbitrary filters.
    // - If server supports `tag`, it will filter server-side.
    // - If not, we will filter client-side after fetching.
    if (nextFilters && nextFilters.tag && nextFilters.tag.trim().length > 0) {
      params.tag = nextFilters.tag.trim();
    }

    axios
      .get(urlFor('notes'), { params })
      .then((res) => {
        const rawNotes = Array.isArray(res.data) ? res.data : [];
        const tagFilter = nextFilters && nextFilters.tag ? nextFilters.tag.trim().toLowerCase() : '';
        const notes = tagFilter
          ? rawNotes.filter((n) => {
              const tags = Array.isArray(n.tags) ? n.tags : [];
              return tags.some((t) => (t && t.name ? String(t.name).toLowerCase() : '').includes(tagFilter));
            })
          : rawNotes;

        this.setState({
          notes,
          searchQuery: nextQuery,
          page: nextPage,
          perPage: nextPerPage,
          // If the server returns fewer than per_page items, we assume there's no next page.
          // Note: if we applied client-side tag filtering, hasMore may become conservative (it can disable Next early).
          // We prefer not to break server-side paging; keep this heuristic on raw server results length.
          hasMore: rawNotes.length >= nextPerPage,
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

  // PUBLIC_INTERFACE
  autosaveNote = (data, id) => {
    /** Autosave an existing note without changing UI state (does not close the editor). */
    if (!id) return Promise.reject(new Error('autosaveNote requires an id'));
    return axios.patch(urlFor(`notes/${id}`), data);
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
    const {
      showNote,
      notes,
      note,
      newTag,
      error,
      searchQuery,
      filters,
      selectedNoteIds,
      page,
      perPage,
      hasMore,
      isLoadingNotes,
      isBulkDeleting
    } = this.state;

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
              autosaveNote={this.autosaveNote}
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
              filters={filters}
              setFilter={this.setFilter}
              selectedNoteIds={selectedNoteIds}
              toggleNoteSelection={this.toggleNoteSelection}
              clearSelection={this.clearSelection}
              bulkDeleteSelectedNotes={this.bulkDeleteSelectedNotes}
              isBulkDeleting={isBulkDeleting}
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
