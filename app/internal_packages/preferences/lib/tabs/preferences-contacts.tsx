import React from 'react';
import { localized, Utils } from 'mailspring-exports';
import { SettingsListPage } from 'mailspring-component-kit';
import PreferencesContactSourceList, { CardDAVSource } from './preferences-contact-source-list';
import PreferencesContactSourceDetails from './preferences-contact-source-details';

interface PreferencesContactsState {
  sources: CardDAVSource[];
  selected: CardDAVSource | null;
}

class PreferencesContacts extends React.Component<
  Record<string, unknown>,
  PreferencesContactsState
> {
  static displayName = 'PreferencesContacts';

  constructor(props: Record<string, unknown>) {
    super(props);
    this.state = this._getStateFromConfig();
  }

  _getStateFromConfig(): PreferencesContactsState {
    const sources = (AppEnv.config.get('core.carddav.sources') as CardDAVSource[]) || [];
    return {
      sources,
      selected: null,
    };
  }

  _saveSources(sources: CardDAVSource[]) {
    AppEnv.config.set('core.carddav.sources', sources);
    this.setState({ sources });
  }

  _onAddSource = () => {
    const newSource: CardDAVSource = {
      id: Utils.generateTempId(),
      name: '',
      url: '',
      username: '',
      enabled: true,
    };
    const sources = [...this.state.sources, newSource];
    this._saveSources(sources);
    this.setState({ selected: newSource });
  };

  _onSelectSource = (source: CardDAVSource) => {
    this.setState({ selected: source });
  };

  _onRemoveSource = (source: CardDAVSource) => {
    const sources = this.state.sources.filter((s) => s.id !== source.id);
    this._saveSources(sources);
    this.setState({ selected: null });
  };

  _onSourceUpdated = (source: CardDAVSource, updates: Partial<CardDAVSource>) => {
    const sources = this.state.sources.map((s) => (s.id === source.id ? { ...s, ...updates } : s));
    this._saveSources(sources);
    if (this.state.selected?.id === source.id) {
      this.setState({ selected: { ...source, ...updates } });
    }
  };

  render() {
    const { sources, selected } = this.state;
    return (
      <SettingsListPage
        tabId="Contacts"
        className="container-contacts"
        open={!!selected}
        page={
          <PreferencesContactSourceDetails
            source={selected}
            onSourceUpdated={this._onSourceUpdated}
          />
        }
        backLabel={localized('Contacts')}
        onBack={() => this.setState({ selected: null })}
        deleteLabel={localized('Remove CardDAV Source')}
        onDelete={selected ? () => this._onRemoveSource(selected) : undefined}
      >
        <PreferencesContactSourceList
          sources={sources}
          onAddSource={this._onAddSource}
          onSelectSource={this._onSelectSource}
        />
      </SettingsListPage>
    );
  }
}

export default PreferencesContacts;
