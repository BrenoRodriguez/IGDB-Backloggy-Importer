import { defineRelations } from 'drizzle-orm'
import * as schema from './schema/index.js'

export const relations = defineRelations(
  schema,
  ({
    one,
    many,
    franchise,
    franchiseGame,
    company,
    companyGame,
    platform,
    platformGame,
    backlogEntry,
    game,
    collectionGame,
    languageSupport,
    gameGame,
    settings,
    user,
    genre,
    tagSettings,
    priority,
    backlogEntryGenre,
    customTag,
    collection,
    session,
    account,
  }) => ({
    user: {
      sessions: many.session({
        from: user.id,
        to: session.userId,
      }),
      accounts: many.account({
        from: user.id,
        to: account.userId,
      }),
      backlogEntries: many.backlogEntry({
        from: user.id,
        to: backlogEntry.userId,
      }),
      settings: one.settings({
        from: user.id,
        to: settings.userId,
      }),
    },
    session: {
      user: one.user({
        from: session.userId,
        to: user.id,
      }),
    },
    account: {
      user: one.user({
        from: account.userId,
        to: user.id,
      }),
    },
    franchise: {
      game: many.franchiseGame({
        from: franchise.igdbId,
        to: franchiseGame.franchiseId,
      }),
    },
    company: {
      parent: one.company({
        from: company.parentId,
        to: company.igdbId,
        alias: 'parent_company',
      }),
      children: many.company({
        from: company.igdbId,
        to: company.parentId,
        alias: 'parent_company',
      }),
      game: many.companyGame({
        from: company.igdbId,
        to: companyGame.companyId,
      }),
    },
    platform: {
      games: many.platformGame({
        from: platform.igdbId,
        to: platformGame.platformId,
      }),
      backlogEntries: many.backlogEntry({
        from: platform.igdbId,
        to: backlogEntry.platformId,
      }),
    },
    game: {
      franchises: many.franchiseGame({
        from: game.igdbId,
        to: franchiseGame.gameId,
      }),
      companies: many.companyGame({
        from: game.igdbId,
        to: companyGame.gameId,
      }),
      platforms: many.platformGame({
        from: game.igdbId,
        to: platformGame.gameId,
      }),
      collectionGames: many.collectionGame({
        from: game.igdbId,
        to: collectionGame.gameId,
      }),
      languageSupport: many.languageSupport({
        from: game.igdbId,
        to: languageSupport.gameId,
      }),
      relatedGames: many.gameGame({
        from: game.igdbId,
        to: gameGame.relatedGameId,
        alias: 'game_relations',
      }),
      baseGames: many.gameGame({
        from: game.igdbId,
        to: gameGame.baseGameId,
        alias: 'base_game',
      }),
      backlogEntries: many.backlogEntry({
        from: game.igdbId,
        to: backlogEntry.gameIGDBId,
      }),
    },
    languageSupport: {
      game: one.game({
        from: languageSupport.gameId,
        to: game.igdbId,
      }),
    },
    gameGame: {
      baseGame: one.game({
        from: gameGame.baseGameId,
        to: game.igdbId,
        alias: 'base_game',
      }),
      relatedGame: one.game({
        from: gameGame.relatedGameId,
        to: game.igdbId,
        alias: 'game_relations',
      }),
    },
    franchiseGame: {
      franchise: one.franchise({
        from: franchiseGame.franchiseId,
        to: franchise.igdbId,
      }),
      game: one.game({
        from: franchiseGame.gameId,
        to: game.igdbId,
      }),
    },
    companyGame: {
      company: one.company({
        from: companyGame.companyId,
        to: company.igdbId,
      }),
      game: one.game({
        from: companyGame.gameId,
        to: game.igdbId,
      }),
    },
    platformGame: {
      platform: one.platform({
        from: platformGame.platformId,
        to: platform.igdbId,
      }),
      game: one.game({
        from: platformGame.gameId,
        to: game.igdbId,
      }),
    },
    collectionGame: {
      collection: one.collection({
        from: collectionGame.collectionId,
        to: collection.igdbId,
      }),
      game: one.game({
        from: collectionGame.gameId,
        to: game.igdbId,
      }),
    },
    settings: {
      user: one.user({
        from: settings.userId,
        to: user.id,
      }),
      genres: many.genre({
        from: settings.userId,
        to: genre.userId,
      }),
      tagSettings: many.tagSettings({
        from: settings.userId,
        to: tagSettings.userId,
      }),
      priorities: many.priority({
        from: settings.userId,
        to: priority.userId,
      }),
    },
    genre: {
      settings: one.settings({
        from: genre.userId,
        to: settings.userId,
      }),
      backlogEntries: many.backlogEntryGenre({
        from: genre.id,
        to: backlogEntryGenre.genreId,
      }),
    },
    tagSettings: {
      settings: one.settings({
        from: tagSettings.userId,
        to: settings.userId,
      }),
    },
    priority: {
      settings: one.settings({
        from: priority.userId,
        to: settings.userId,
      }),
      backlogEntries: many.backlogEntry({
        from: priority.id,
        to: backlogEntry.priorityId,
      }),
    },
    backlogEntry: {
      user: one.user({
        from: backlogEntry.userId,
        to: user.id,
      }),
      game: one.game({
        from: backlogEntry.gameIGDBId,
        to: game.igdbId,
      }),
      platform: one.platform({
        from: backlogEntry.platformId,
        to: platform.igdbId,
      }),
      priority: one.priority({
        from: backlogEntry.priorityId,
        to: priority.id,
      }),
      customTags: many.customTag({
        from: backlogEntry.id,
        to: customTag.entryId,
      }),
      genres: many.backlogEntryGenre({
        from: backlogEntry.id,
        to: backlogEntryGenre.backlogEntryId,
      }),
    },
    customTag: {
      backlogEntry: one.backlogEntry({
        from: customTag.entryId,
        to: backlogEntry.id,
      }),
    },
    backlogEntryGenre: {
      backlogEntry: one.backlogEntry({
        from: backlogEntryGenre.backlogEntryId,
        to: backlogEntry.id,
      }),
      genre: one.genre({
        from: backlogEntryGenre.genreId,
        to: genre.id,
      }),
    },
  }),
)
