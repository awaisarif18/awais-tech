ALTER TABLE `posts` ADD `show_on` text DEFAULT '[]' NOT NULL;--> statement-breakpoint
-- The first post is about the travel chatbot: link it from that case study and the RAG service page.
UPDATE `posts` SET `show_on` = '["/rag-chatbots","/projects/pakistan-north-travel-ai"]' WHERE `slug` = 'knowledge-base-rag-chatbot-that-says-i-dont-know';
